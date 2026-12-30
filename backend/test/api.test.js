import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

process.env.DB_PATH = ':memory:';
process.env.NODE_ENV = 'test';
process.env.PAYMENT_MODE = 'simulation';
process.env.PAYMENT_WEBHOOK_SECRET = 'test-webhook-secret';

const { default: app } = await import('../src/app.js');

let server;
let baseUrl;

const VALID_CUSTOMER = {
  productId: 2,
  customerName: 'Mariana Alves',
  customerEmail: 'mariana@doceriacentral.com.br',
  customerPhone: '(85) 99876-5432',
  customerDocument: '529.982.247-25',
  businessName: 'Doceria Central',
};

function signPayload(rawBody) {
  const digest = crypto
    .createHmac('sha256', process.env.PAYMENT_WEBHOOK_SECRET)
    .update(rawBody, 'utf8')
    .digest('hex');
  return `sha256=${digest}`;
}

async function apiJson(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json();
  return { status: res.status, body };
}

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/health e GET /api/products retornam catálogo inicial', async () => {
  const health = await apiJson('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.ok, true);
  assert.equal(health.body.paymentMode, 'simulation');

  const products = await apiJson('/api/products');
  assert.equal(products.status, 200);
  assert.equal(products.body.items.length, 3);
  assert.equal(products.body.items[0].price, 290);
  assert.equal(products.body.items[1].price, 590);
  assert.equal(products.body.items[2].price, 890);
});

test('POST /api/orders valida campos obrigatórios e rejeita CPF inválido', async () => {
  const invalid = await apiJson('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      productId: 2,
      customerName: 'AB',
      customerEmail: 'invalido',
      customerPhone: '123',
      customerDocument: '11111111111',
    }),
  });

  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'VALIDATION_ERROR');
  assert.ok(invalid.body.error.details.length >= 4);

  const missingProduct = await apiJson('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ ...VALID_CUSTOMER, productId: 999 }),
  });
  assert.equal(missingProduct.status, 404);
});

test('Fluxo completo Pix com cálculo de preço no backend, Idempotency-Key e webhook assinado', async () => {
  // Mesmo se o cliente tentar adulterar preço ou status, o backend ignora
  const created = await apiJson('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      ...VALID_CUSTOMER,
      amount: 1,
      amountCents: 100,
      status: 'paid',
    }),
  });

  assert.equal(created.status, 201);
  assert.equal(created.body.status, 'pending');
  assert.equal(created.body.amount, 590);
  assert.equal(created.body.amountCents, 59000);
  const orderId = created.body.id;

  const idemKey = `idem-${crypto.randomUUID()}`;
  const firstCharge = await apiJson(`/api/orders/${orderId}/payments`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idemKey },
    body: JSON.stringify({ method: 'pix' }),
  });

  assert.equal(firstCharge.status, 201);
  assert.equal(firstCharge.body.idempotentReplay, false);
  assert.equal(firstCharge.body.order.status, 'awaiting_payment');
  assert.equal(firstCharge.body.payment.status, 'pending');
  assert.ok(firstCharge.body.payment.pixCode.includes('BR.GOV.BCB.PIX'));

  // Replay com a mesma Idempotency-Key retorna a mesma cobrança sem duplicar
  const replay = await apiJson(`/api/orders/${orderId}/payments`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idemKey },
    body: JSON.stringify({ method: 'pix' }),
  });

  assert.equal(replay.status, 200);
  assert.equal(replay.body.idempotentReplay, true);
  assert.equal(replay.body.payment.id, firstCharge.body.payment.id);

  // Webhook sem assinatura válida deve ser bloqueado (401)
  const webhookBody = JSON.stringify({
    eventId: `evt_${crypto.randomBytes(6).toString('hex')}`,
    eventType: 'payment.paid',
    externalId: firstCharge.body.payment.externalId,
  });

  const unsignedWebhook = await fetch(`${baseUrl}/api/webhooks/payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': 'sha256=assinatura-invalida',
    },
    body: webhookBody,
  });
  assert.equal(unsignedWebhook.status, 401);

  // Webhook assinado corretamente confirma o pagamento e o pedido
  const validSig = signPayload(webhookBody);
  const signedRes = await fetch(`${baseUrl}/api/webhooks/payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': validSig,
    },
    body: webhookBody,
  });
  const signedJson = await signedRes.json();
  assert.equal(signedRes.status, 200);
  assert.equal(signedJson.duplicate, false);
  assert.equal(signedJson.payment.status, 'paid');
  assert.equal(signedJson.order.status, 'paid');

  // Reenvio do mesmo eventId é tratado de forma idempotente
  const duplicateRes = await fetch(`${baseUrl}/api/webhooks/payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': validSig,
    },
    body: webhookBody,
  });
  const duplicateJson = await duplicateRes.json();
  assert.equal(duplicateRes.status, 200);
  assert.equal(duplicateJson.duplicate, true);

  // Impede novo pagamento ou cancelamento após pedido pago (409)
  const payAgain = await apiJson(`/api/orders/${orderId}/payments`, {
    method: 'POST',
    body: JSON.stringify({ method: 'pix' }),
  });
  assert.equal(payAgain.status, 409);

  const cancelPaid = await apiJson(`/api/orders/${orderId}/cancel`, {
    method: 'POST',
  });
  assert.equal(cancelPaid.status, 409);
});

test('Fluxo de falha seguido de retentativa bem-sucedida e histórico de tentativas', async () => {
  const created = await apiJson('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ ...VALID_CUSTOMER, productId: 1 }),
  });
  assert.equal(created.status, 201);
  const orderId = created.body.id;

  const firstAttempt = await apiJson(`/api/orders/${orderId}/payments`, {
    method: 'POST',
    body: JSON.stringify({ method: 'credit_card' }),
  });
  assert.equal(firstAttempt.status, 201);

  const failed = await apiJson(
    `/api/payments/${firstAttempt.body.payment.id}/simulate-webhook`,
    {
      method: 'POST',
      body: JSON.stringify({ outcome: 'failed', failureReason: 'Cartão sem limite disponível.' }),
    }
  );
  assert.equal(failed.status, 200);
  assert.equal(failed.body.order.status, 'failed');
  assert.equal(failed.body.payment.failureReason, 'Cartão sem limite disponível.');

  // Segunda tentativa após falha
  const secondAttempt = await apiJson(`/api/orders/${orderId}/payments`, {
    method: 'POST',
    body: JSON.stringify({ method: 'pix' }),
  });
  assert.equal(secondAttempt.status, 201);
  assert.equal(secondAttempt.body.order.status, 'awaiting_payment');

  const approved = await apiJson(
    `/api/payments/${secondAttempt.body.payment.id}/simulate-webhook`,
    {
      method: 'POST',
      body: JSON.stringify({ outcome: 'paid' }),
    }
  );
  assert.equal(approved.status, 200);
  assert.equal(approved.body.order.status, 'paid');

  const orderDetails = await apiJson(`/api/orders/${orderId}`);
  assert.equal(orderDetails.status, 200);
  assert.equal(orderDetails.body.payments.length, 2);
});

test('Cancelamento de pedido encerra cobrança pendente e bloqueia novos pagamentos', async () => {
  const created = await apiJson('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ ...VALID_CUSTOMER, productId: 3 }),
  });
  const orderId = created.body.id;

  await apiJson(`/api/orders/${orderId}/payments`, {
    method: 'POST',
    body: JSON.stringify({ method: 'pix' }),
  });

  const canceled = await apiJson(`/api/orders/${orderId}/cancel`, {
    method: 'POST',
  });
  assert.equal(canceled.status, 200);
  assert.equal(canceled.body.status, 'canceled');
  assert.equal(canceled.body.latestPayment.status, 'canceled');

  const retryAfterCancel = await apiJson(`/api/orders/${orderId}/payments`, {
    method: 'POST',
    body: JSON.stringify({ method: 'pix' }),
  });
  assert.equal(retryAfterCancel.status, 409);
});

test('GET /api/orders filtra por status e GET /api-docs.json expõe OpenAPI 3.0', async () => {
  const paidOrders = await apiJson('/api/orders?status=paid&limit=10&offset=0');
  assert.equal(paidOrders.status, 200);
  assert.ok(paidOrders.body.items.length >= 2);
  assert.ok(paidOrders.body.items.every((item) => item.status === 'paid'));

  const spec = await apiJson('/api-docs.json');
  assert.equal(spec.status, 200);
  assert.equal(spec.body.openapi, '3.0.3');
  assert.ok(spec.body.paths['/api/orders']);
});
