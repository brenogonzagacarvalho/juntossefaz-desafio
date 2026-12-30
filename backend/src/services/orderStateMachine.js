import { AppError } from '../middlewares/errorHandler.js';

const ORDER_TRANSITIONS = {
  pending: new Set(['awaiting_payment', 'canceled']),
  awaiting_payment: new Set(['paid', 'failed', 'canceled']),
  failed: new Set(['awaiting_payment', 'canceled']),
  paid: new Set(),
  canceled: new Set(),
};

const PAYMENT_TRANSITIONS = {
  pending: new Set(['paid', 'failed', 'canceled']),
  paid: new Set(),
  failed: new Set(),
  canceled: new Set(),
};

export function canTransitionOrder(currentStatus, nextStatus) {
  return ORDER_TRANSITIONS[currentStatus]?.has(nextStatus) ?? false;
}

export function canTransitionPayment(currentStatus, nextStatus) {
  return PAYMENT_TRANSITIONS[currentStatus]?.has(nextStatus) ?? false;
}

export function assertOrderTransition(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return;

  if (!canTransitionOrder(currentStatus, nextStatus)) {
    throw new AppError(
      409,
      'INVALID_ORDER_STATE',
      `Não é possível alterar o pedido do estado "${currentStatus}" para "${nextStatus}".`
    );
  }
}

export function assertPaymentTransition(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return;

  if (!canTransitionPayment(currentStatus, nextStatus)) {
    throw new AppError(
      409,
      'INVALID_PAYMENT_STATE',
      `Não é possível alterar o pagamento do estado "${currentStatus}" para "${nextStatus}".`
    );
  }
}
