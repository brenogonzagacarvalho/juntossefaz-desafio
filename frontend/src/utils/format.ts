import type { OrderStatus, PaymentMethod, PaymentStatus } from '../types/checkout';

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function maskPhone(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function maskDocument(value: string): string {
  const digits = onlyDigits(value).slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function formatMethod(method: PaymentMethod): string {
  return method === 'pix' ? 'Pix' : 'Cartão de crédito';
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; tone: 'neutral' | 'warning' | 'success' | 'danger' | 'muted'; hint: string }
> = {
  pending: {
    label: 'Pedido criado',
    tone: 'neutral',
    hint: 'Pedido registrado aguardando início da cobrança.',
  },
  awaiting_payment: {
    label: 'Aguardando pagamento',
    tone: 'warning',
    hint: 'Cobrança iniciada. Aguardando confirmação do gateway.',
  },
  paid: {
    label: 'Pagamento aprovado',
    tone: 'success',
    hint: 'Pagamento confirmado com sucesso! Nossa equipe já pode iniciar a entrega.',
  },
  failed: {
    label: 'Pagamento recusado',
    tone: 'danger',
    hint: 'A tentativa não foi aprovada. Você pode tentar pagar novamente.',
  },
  canceled: {
    label: 'Pedido cancelado',
    tone: 'muted',
    hint: 'Este pedido foi cancelado e não pode mais receber pagamentos.',
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; tone: 'warning' | 'success' | 'danger' | 'muted' }
> = {
  pending: { label: 'Pendente', tone: 'warning' },
  paid: { label: 'Aprovado', tone: 'success' },
  failed: { label: 'Recusado', tone: 'danger' },
  canceled: { label: 'Cancelado', tone: 'muted' },
};
