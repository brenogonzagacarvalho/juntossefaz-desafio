import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.env.DB_PATH || 'database.db');
db.exec(`CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT,description TEXT,price_cents INTEGER);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT,customer_name TEXT,customer_email TEXT,customer_phone TEXT,product_id INTEGER,amount_cents INTEGER,status TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);`);
db.prepare('INSERT OR IGNORE INTO products VALUES(1,?,?,70000)').run('Catálogo digital + WhatsApp organizado','Catálogo digital com botão direto para o WhatsApp, perfil do Google organizado e suporte de TI para pequenas empresas.');
export default db;
