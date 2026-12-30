import crypto from 'node:crypto';
import { env } from '../../config/env.js';

function buildSimulatedPixCode(order, externalId) {
  const amount = (order.amountCents / 100).toFixed(2);
  const sanitizedRef = `${order.id}-${externalId.slice(-6)}`.replace(/[^A-Z0-9-]/gi, '').toUpperCase();
  return [
    '00020126580014BR.GOV.BCB.PIX',
    '0136SIMULADO-CATALOGO-WHATSAPP-SANDBOX',
    '520400005303986',
    `54${String(amount.length).padStart(2, '0')}${amount}`,
    '5802BR',
    '5925CATALOGO DIGITAL SIMULADO',
    '6009SAO PAULO',
    `62${String(sanitizedRef.length + 4).padStart(2, '0')}05${String(sanitizedRef.length).padStart(2, '0')}${sanitizedRef}`,
    '6304SIMU',
  ].join('');
}

export const simulationGateway = {
  name: 'simulation',
  mode: 'simulation',

  async createCharge({ order, method }) {
    const externalId = `sim_tx_${crypto.randomBytes(8).toString('hex')}`;
    const expiresAt = new Date(
      Date.now() + env.paymentExpirationMinutes * 60 * 1000
    ).toISOString();

    return {
      gateway: this.name,
      mode: this.mode,
      externalId,
      status: 'pending',
      pixCode: method === 'pix' ? buildSimulatedPixCode(order, externalId) : null,
      checkoutUrl: `/simulated-checkout/${externalId}`,
      expiresAt,
    };
  },

  signWebhookPayload(rawPayload) {
    const digest = crypto
      .createHmac('sha256', env.paymentWebhookSecret)
      .update(rawPayload, 'utf8')
      .digest('hex');
    return `sha256=${digest}`;
  },

  verifyWebhookSignature(rawPayload, signatureHeader) {
    if (!signatureHeader || typeof signatureHeader !== 'string') {
      return false;
    }

    const expected = this.signWebhookPayload(rawPayload);
    const providedBuf = Buffer.from(signatureHeader.trim(), 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');

    if (providedBuf.length !== expectedBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  },

  buildSimulatedWebhookEvent({ externalId, outcome, failureReason }) {
    const defaultFailureReason =
      outcome === 'failed'
        ? 'Pagamento recusado no ambiente de simulação (saldo ou validação simulada).'
        : outcome === 'canceled'
          ? 'Pagamento cancelado no ambiente de simulação.'
          : null;

    return {
      eventId: `evt_${crypto.randomBytes(8).toString('hex')}`,
      eventType: `payment.${outcome}`,
      externalId,
      failureReason: failureReason || defaultFailureReason,
      occurredAt: new Date().toISOString(),
    };
  },
};
