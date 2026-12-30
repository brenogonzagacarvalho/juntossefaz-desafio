import { z } from 'zod';

function onlyDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

export function isValidCpf(raw) {
  const digits = onlyDigits(raw);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(digits[i]) * (10 - i);
  }
  let check = (sum * 10) % 11;
  if (check === 10) check = 0;
  if (check !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i += 1) {
    sum += Number(digits[i]) * (11 - i);
  }
  check = (sum * 10) % 11;
  if (check === 10) check = 0;
  return check === Number(digits[10]);
}

export function isValidCnpj(raw) {
  const digits = onlyDigits(raw);
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) return false;

  const calcDigit = (base, weights) => {
    const sum = base.split('').reduce((acc, num, idx) => acc + Number(num) * weights[idx], 0);
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };

  const firstWeights = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const secondWeights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const d1 = calcDigit(digits.slice(0, 12), firstWeights);
  if (d1 !== Number(digits[12])) return false;

  const d2 = calcDigit(digits.slice(0, 13), secondWeights);
  return d2 === Number(digits[13]);
}

export function isValidCpfOrCnpj(raw) {
  const digits = onlyDigits(raw);
  if (digits.length === 11) return isValidCpf(digits);
  if (digits.length === 14) return isValidCnpj(digits);
  return false;
}

export const ORDER_STATUSES = ['pending', 'awaiting_payment', 'paid', 'failed', 'canceled'];

export const createOrderSchema = z.object({
  productId: z.coerce
    .number({ error: 'Selecione um serviço válido.' })
    .int({ error: 'O identificador do serviço deve ser inteiro.' })
    .positive({ error: 'Selecione um serviço válido.' }),
  customerName: z
    .string({ error: 'Informe seu nome completo.' })
    .trim()
    .min(3, { error: 'O nome deve ter pelo menos 3 caracteres.' })
    .max(120, { error: 'O nome deve ter no máximo 120 caracteres.' }),
  customerEmail: z
    .string({ error: 'Informe seu e-mail.' })
    .trim()
    .email({ error: 'Informe um endereço de e-mail válido.' })
    .max(160, { error: 'O e-mail é muito longo.' })
    .transform((v) => v.toLowerCase()),
  customerPhone: z
    .string({ error: 'Informe seu WhatsApp ou telefone com DDD.' })
    .transform(onlyDigits)
    .refine((d) => d.length === 10 || d.length === 11, {
      error: 'Informe um telefone/WhatsApp válido com DDD (10 ou 11 dígitos).',
    }),
  customerDocument: z
    .string({ error: 'Informe um CPF ou CNPJ válido.' })
    .transform(onlyDigits)
    .refine(isValidCpfOrCnpj, {
      error: 'Informe um CPF ou CNPJ válido.',
    }),
  businessName: z
    .string({ error: 'O nome do negócio deve ser texto.' })
    .trim()
    .max(120, { error: 'O nome do negócio deve ter no máximo 120 caracteres.' })
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const createPaymentSchema = z.object({
  method: z
    .enum(['pix', 'credit_card'], {
      error: 'Método de pagamento inválido. Use "pix" ou "credit_card".',
    })
    .default('pix'),
});

export const listOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES, { error: 'Filtro de status inválido.' }).optional(),
  limit: z.coerce.number({ error: 'Limite inválido.' }).int().min(1).max(50).default(20),
  offset: z.coerce.number({ error: 'Offset inválido.' }).int().min(0).default(0),
});

export const webhookPayloadSchema = z.object({
  eventId: z.string({ error: 'eventId obrigatório.' }).trim().min(3, { error: 'eventId obrigatório.' }),
  eventType: z.enum(['payment.paid', 'payment.failed', 'payment.canceled'], {
    error: 'eventType inválido.',
  }),
  externalId: z.string({ error: 'externalId obrigatório.' }).trim().min(3, { error: 'externalId obrigatório.' }),
  failureReason: z.string().trim().max(200).optional().nullable(),
  occurredAt: z.string().optional(),
});

export const simulateWebhookSchema = z.object({
  outcome: z.enum(['paid', 'failed', 'canceled'], {
    error: 'Resultado inválido. Use "paid", "failed" ou "canceled".',
  }),
  failureReason: z.string().trim().max(200).optional(),
});
