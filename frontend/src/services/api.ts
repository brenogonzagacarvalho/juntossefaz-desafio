import type {
  CreateOrderPayload,
  HealthResponse,
  Order,
  OrderStatus,
  OrdersListResponse,
  Payment,
  PaymentMethod,
  Product,
  ValidationIssue,
} from '../types/checkout';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: ValidationIssue[];

  constructor(status: number, code: string, message: string, details?: ValidationIssue[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Não foi possível conectar à API. Verifique se o backend está em execução.'
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const err = data?.error;
    throw new ApiError(
      response.status,
      err?.code || 'REQUEST_FAILED',
      err?.message || 'Não foi possível concluir a operação.',
      Array.isArray(err?.details) ? err.details : undefined
    );
  }

  return data as T;
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const api = {
  getHealth() {
    return request<HealthResponse>('/api/health');
  },

  async getProducts(): Promise<Product[]> {
    const data = await request<{ items: Product[] }>('/api/products');
    return data.items;
  },

  createOrder(payload: CreateOrderPayload) {
    return request<Order>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getOrder(orderId: string) {
    return request<Order>(`/api/orders/${encodeURIComponent(orderId.trim())}`);
  },

  listOrders(params?: { status?: OrderStatus | ''; limit?: number; offset?: number }) {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));
    const qs = query.toString();
    return request<OrdersListResponse>(`/api/orders${qs ? `?${qs}` : ''}`);
  },

  initiatePayment(orderId: string, method: PaymentMethod, idempotencyKey: string) {
    return request<{ payment: Payment; order: Order; idempotentReplay: boolean }>(
      `/api/orders/${encodeURIComponent(orderId)}/payments`,
      {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify({ method }),
      }
    );
  },

  cancelOrder(orderId: string) {
    return request<Order>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
    });
  },

  simulateWebhook(
    paymentId: string,
    outcome: 'paid' | 'failed' | 'canceled',
    failureReason?: string
  ) {
    return request<{ simulated: boolean; eventId: string; payment: Payment; order: Order }>(
      `/api/payments/${encodeURIComponent(paymentId)}/simulate-webhook`,
      {
        method: 'POST',
        body: JSON.stringify({ outcome, ...(failureReason ? { failureReason } : {}) }),
      }
    );
  },
};
