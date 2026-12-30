export type OrderStatus = 'pending' | 'awaiting_payment' | 'paid' | 'failed' | 'canceled';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'canceled';
export type PaymentMethod = 'pix' | 'credit_card';

export interface Product {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  features: string[];
  deliveryDays: number;
  priceCents: number;
  price: number;
  featured: boolean;
  active: boolean;
}

export interface Payment {
  id: string;
  orderId: string;
  gateway: string;
  mode: 'simulation' | 'sandbox';
  method: PaymentMethod;
  externalId: string;
  idempotencyKey: string | null;
  amountCents: number;
  amount: number;
  status: PaymentStatus;
  pixCode: string | null;
  checkoutUrl: string | null;
  failureReason: string | null;
  expiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  productId: number;
  productName: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerDocument: string;
  businessName: string | null;
  amountCents: number;
  amount: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  payments?: Payment[];
  latestPayment: Payment | null;
}

export interface CreateOrderPayload {
  productId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerDocument: string;
  businessName?: string;
}

export interface HealthResponse {
  ok: boolean;
  service: string;
  paymentMode: 'simulation' | 'sandbox';
  timestamp: string;
}

export interface OrdersListResponse {
  items: Order[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

export interface ValidationIssue {
  field: string;
  message: string;
}
