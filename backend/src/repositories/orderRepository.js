import db from '../db/database.js';

function mapOrder(row) {
  if (!row) return null;
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    customerDocument: row.customer_document,
    businessName: row.business_name,
    amountCents: row.amount_cents,
    amount: row.amount_cents / 100,
    currency: row.currency,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const orderRepository = {
  create(order) {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO orders (
        id, product_id, product_name, customer_name, customer_email,
        customer_phone, customer_document, business_name, amount_cents,
        currency, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      order.id,
      order.productId,
      order.productName,
      order.customerName,
      order.customerEmail,
      order.customerPhone,
      order.customerDocument,
      order.businessName,
      order.amountCents,
      order.currency || 'BRL',
      order.status,
      now,
      now
    );

    return this.findById(order.id);
  },

  findById(id) {
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    return mapOrder(row);
  },

  findAll({ status, limit = 20, offset = 0 } = {}) {
    if (status) {
      const rows = db
        .prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
        .all(status, limit, offset);
      return rows.map(mapOrder);
    }

    const rows = db
      .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT ? OFFSET ?')
      .all(limit, offset);
    return rows.map(mapOrder);
  },

  count({ status } = {}) {
    if (status) {
      const row = db.prepare('SELECT COUNT(*) AS total FROM orders WHERE status = ?').get(status);
      return Number(row.total);
    }
    const row = db.prepare('SELECT COUNT(*) AS total FROM orders').get();
    return Number(row.total);
  },

  updateStatus(id, status) {
    const now = new Date().toISOString();
    db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id);
    return this.findById(id);
  },
};
