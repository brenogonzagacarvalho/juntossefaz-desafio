import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(backendRoot, '.env'), quiet: true });

export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get port() {
    return Number(process.env.PORT || 3001);
  },
  get frontendUrl() {
    return process.env.FRONTEND_URL || 'http://localhost:5173';
  },
  get dbPath() {
    const raw = process.env.DB_PATH || './data/database.db';
    if (raw === ':memory:') return ':memory:';
    return path.isAbsolute(raw) ? raw : path.resolve(backendRoot, raw);
  },
  get paymentMode() {
    const mode = (process.env.PAYMENT_MODE || 'simulation').toLowerCase();
    return mode === 'sandbox' ? 'sandbox' : 'simulation';
  },
  get paymentWebhookSecret() {
    return process.env.PAYMENT_WEBHOOK_SECRET || 'dev-webhook-secret-change-me';
  },
  get paymentExpirationMinutes() {
    const parsed = Number(process.env.PAYMENT_EXPIRATION_MINUTES || 30);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 30;
  },
  get paymentGatewayProvider() {
    return (process.env.PAYMENT_GATEWAY_PROVIDER || 'juntossefaz').toLowerCase();
  },
  get paymentGatewayBaseUrl() {
    return process.env.PAYMENT_GATEWAY_BASE_URL || '';
  },
  get paymentGatewayApiKey() {
    return process.env.PAYMENT_GATEWAY_API_KEY || '';
  },
};
