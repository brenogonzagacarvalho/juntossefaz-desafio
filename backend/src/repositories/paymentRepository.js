import db from '../db/database.js';

function mapPayment(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderId: row.order_id,
    gateway: row.gateway,
    mode: row.mode,
    method: row.method,
    externalId: row.external_id,
    idempotencyKey: row.idempotency_key,
    amountCents: row.amount_cents,
    amount: row.amount_cents / 100,
    status: row.status,
    pixCode: row.pix_code,
    checkoutUrl: row.checkout_url,
    failureReason: row.failure_reason,
    expiresAt: row.expires_at,
    paidAt: row.paid_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const paymentRepository = {
  create(payment) {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO payments (
        id, order_id, gateway, mode, method, external_id, idempotency_key,
        amount_cents, status, pix_code, checkout_url, failure_reason,
        expires_at, paid_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      payment.id,
      payment.orderId,
      payment.gateway,
      payment.mode,
      payment.method,
      payment.externalId,
      payment.idempotencyKey || null,
      payment.amountCents,
      payment.status,
      payment.pixCode || null,
      payment.checkoutUrl || null,
      payment.failureReason || null,
      payment.expiresAt || null,
      payment.paidAt || null,
      now,
      now
    );

    return this.findById(payment.id);
  },

  findById(id) {
    const row = db.prepare('SELECT * FROM payments WHERE id = ?').get(id);
    return mapPayment(row);
  },

  findByExternalId(externalId) {
    const row = db.prepare('SELECT * FROM payments WHERE external_id = ?').get(externalId);
    return mapPayment(row);
  },

  findByIdempotencyKey(key) {
    if (!key) return null;
    const row = db.prepare('SELECT * FROM payments WHERE idempotency_key = ?').get(key);
    return mapPayment(row);
  },

  findByOrderId(orderId) {
    const rows = db
      .prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC')
      .all(orderId);
    return rows.map(mapPayment);
  },

  findPendingByOrderId(orderId) {
    const row = db
      .prepare("SELECT * FROM payments WHERE order_id = ? AND status = 'pending' ORDER BY created_at DESC LIMIT 1")
      .get(orderId);
    return mapPayment(row);
  },

  updateStatus(id, { status, failureReason = null, paidAt = null }) {
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE payments
      SET status = ?, failure_reason = ?, paid_at = ?, updated_at = ?
      WHERE id = ?
    `).run(status, failureReason, paidAt, now, id);
    return this.findById(id);
  },
};
