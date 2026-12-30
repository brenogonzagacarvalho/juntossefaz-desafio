import db from '../db/database.js';

export const webhookEventRepository = {
  findById(eventId) {
    return db.prepare('SELECT * FROM webhook_events WHERE id = ?').get(eventId) || null;
  },

  create({ id, paymentExternalId, eventType, payloadJson }) {
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO webhook_events (id, payment_external_id, event_type, payload_json, processed_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, paymentExternalId, eventType, payloadJson, now);
  },
};
