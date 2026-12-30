import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const INITIAL_PRODUCTS = [
  {
    id: 1,
    slug: 'catalogo-digital-essencial',
    name: 'Catálogo Digital Essencial',
    tagline: 'Para começar a vender rápido pelo WhatsApp',
    description:
      'Página leve e responsiva com seus principais produtos ou serviços e botão direto para o cliente finalizar o atendimento no WhatsApp.',
    features: [
      'Vitrine mobile com até 30 produtos ou serviços',
      'Botão de pedido direto para o WhatsApp da empresa',
      'Link personalizado pronto para bio do Instagram',
      'Entrega em até 3 dias úteis',
    ],
    deliveryDays: 3,
    priceCents: 29000,
    featured: 0,
  },
  {
    id: 2,
    slug: 'catalogo-whatsapp-organizado',
    name: 'Catálogo Digital + WhatsApp Organizado',
    tagline: 'O pacote mais escolhido por pequenos negócios',
    description:
      'Catálogo digital completo integrado a mensagens pré-preenchidas no WhatsApp Business, além do perfil do Google ajustado para atrair clientes locais.',
    features: [
      'Catálogo completo organizado por categorias e busca',
      'Mensagem automática com nome e preço do item no WhatsApp',
      'Organização de respostas rápidas e catálogo no WhatsApp Business',
      'Ajuste do perfil no Google Meu Negócio',
      'Entrega em até 5 dias úteis',
    ],
    deliveryDays: 5,
    priceCents: 59000,
    featured: 1,
  },
  {
    id: 3,
    slug: 'combo-presenca-digital-completa',
    name: 'Combo Presença Digital Completa',
    tagline: 'Vitrine online, atendimento padronizado e suporte contínuo',
    description:
      'Solução ponta a ponta para negócios locais que querem profissionalizar atendimento, vendas pelo WhatsApp e presença no balcão físico.',
    features: [
      'Tudo do plano Catálogo Digital + WhatsApp Organizado',
      'Arte de QR Code pronta para impressão em balcão ou mesas',
      'Treinamento rápido em vídeo para a equipe atualizar itens',
      '30 dias de suporte técnico prioritário via WhatsApp',
      'Entrega em até 7 dias úteis',
    ],
    deliveryDays: 7,
    priceCents: 89000,
    featured: 0,
  },
];

function createDatabase() {
  const dbPath = env.dbPath;
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
  db.exec(schemaSql);

  const insertProduct = db.prepare(`
    INSERT OR IGNORE INTO products (
      id, slug, name, tagline, description, features_json, delivery_days, price_cents, featured, active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  for (const item of INITIAL_PRODUCTS) {
    insertProduct.run(
      item.id,
      item.slug,
      item.name,
      item.tagline,
      item.description,
      JSON.stringify(item.features),
      item.deliveryDays,
      item.priceCents,
      item.featured
    );
  }

  return db;
}

export const db = createDatabase();
export default db;
