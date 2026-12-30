import db from '../db/database.js';

function mapProduct(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    features: JSON.parse(row.features_json),
    deliveryDays: row.delivery_days,
    priceCents: row.price_cents,
    price: row.price_cents / 100,
    featured: Boolean(row.featured),
    active: Boolean(row.active),
  };
}

export const productRepository = {
  findAllActive() {
    const rows = db
      .prepare('SELECT * FROM products WHERE active = 1 ORDER BY price_cents ASC')
      .all();
    return rows.map(mapProduct);
  },

  findById(id) {
    const row = db
      .prepare('SELECT * FROM products WHERE id = ? AND active = 1')
      .get(id);
    return mapProduct(row);
  },
};
