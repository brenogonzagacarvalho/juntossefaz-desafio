import db from '../db/database.js';
import { AppError } from '../middlewares/errorHandler.js';
import { orderRepository } from '../repositories/orderRepository.js';
import { paymentRepository } from '../repositories/paymentRepository.js';
import { webhookEventRepository } from '../repositories/webhookEventRepository.js';
import { webhookPayloadSchema } from '../validators/schemas.js';
import { assertOrderTransition, assertPaymentTransition } from './orderStateMachine.js';
import { getPaymentGateway } from './payment/gatewayFactory.js';

const EVENT_TO_STATUS = {
  'payment.paid': 'paid',
  'payment.failed': 'failed',
  'payment.canceled': 'canceled',
};

export const webhookService = {
  processWebhook({ rawBody, signature, body }) {
    const gateway = getPaymentGateway();
    const payloadString = typeof rawBody === 'string' && rawBody.length > 0
      ? rawBody
      : JSON.stringify(body || {});

    if (!gateway.verifyWebhookSignature(payloadString, signature)) {
      throw new AppError(
        401,
        'INVALID_WEBHOOK_SIGNATURE',
        'Assinatura do webhook ausente ou inválida.'
      );
    }

    const payload = webhookPayloadSchema.parse(body);

    const existingEvent = webhookEventRepository.findById(payload.eventId);
    if (existingEvent) {
      const existingPayment = paymentRepository.findByExternalId(payload.externalId);
      const existingOrder = existingPayment ? orderRepository.findById(existingPayment.orderId) : null;
      return {
        duplicate: true,
        eventId: payload.eventId,
        payment: existingPayment,
        order: existingOrder,
      };
    }

    const payment = paymentRepository.findByExternalId(payload.externalId);
    if (!payment) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Transação informada no webhook não encontrada.');
    }

    const order = orderRepository.findById(payment.orderId);
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Pedido vinculado à transação não encontrado.');
    }

    const nextStatus = EVENT_TO_STATUS[payload.eventType];
    assertPaymentTransition(payment.status, nextStatus);
    assertOrderTransition(order.status, nextStatus);

    let updatedPayment;
    let updatedOrder;

    db.exec('BEGIN');
    try {
      webhookEventRepository.create({
        id: payload.eventId,
        paymentExternalId: payload.externalId,
        eventType: payload.eventType,
        payloadJson: payloadString,
      });

      updatedPayment = paymentRepository.updateStatus(payment.id, {
        status: nextStatus,
        failureReason: nextStatus === 'paid' ? null : payload.failureReason || null,
        paidAt: nextStatus === 'paid' ? new Date().toISOString() : null,
      });

      updatedOrder = orderRepository.updateStatus(order.id, nextStatus);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return {
      duplicate: false,
      eventId: payload.eventId,
      payment: updatedPayment,
      order: updatedOrder,
    };
  },
};
