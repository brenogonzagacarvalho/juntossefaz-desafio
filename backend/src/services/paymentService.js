import crypto from 'node:crypto';
import db from '../db/database.js';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.js';
import { orderRepository } from '../repositories/orderRepository.js';
import { paymentRepository } from '../repositories/paymentRepository.js';
import { assertOrderTransition } from './orderStateMachine.js';
import { getPaymentGateway } from './payment/gatewayFactory.js';
import { simulationGateway } from './payment/simulationGateway.js';
import { webhookService } from './webhookService.js';

function generatePaymentId() {
  return `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export const paymentService = {
  async initiatePayment({ orderId, method, idempotencyKey }) {
    const order = orderRepository.findById(orderId);
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Pedido não encontrado.');
    }

    if (idempotencyKey) {
      const existingByKey = paymentRepository.findByIdempotencyKey(idempotencyKey);
      if (existingByKey) {
        if (existingByKey.orderId !== order.id) {
          throw new AppError(
            409,
            'IDEMPOTENCY_KEY_CONFLICT',
            'A chave de idempotência informada já foi utilizada em outro pedido.'
          );
        }

        return {
          payment: existingByKey,
          order,
          idempotentReplay: true,
        };
      }
    }

    if (order.status === 'paid') {
      throw new AppError(409, 'ORDER_ALREADY_PAID', 'Este pedido já foi pago e confirmado.');
    }

    if (order.status === 'canceled') {
      throw new AppError(
        409,
        'ORDER_CANCELED',
        'Este pedido foi cancelado. Crie um novo pedido para iniciar outro pagamento.'
      );
    }

    const existingPending = paymentRepository.findPendingByOrderId(order.id);
    if (existingPending) {
      throw new AppError(
        409,
        'PAYMENT_ALREADY_PENDING',
        'Já existe uma cobrança pendente para este pedido. Conclua ou cancele antes de iniciar outra.',
        { paymentId: existingPending.id }
      );
    }

    assertOrderTransition(order.status, 'awaiting_payment');

    const gateway = getPaymentGateway();
    const charge = await gateway.createCharge({ order, method, idempotencyKey });

    let payment;
    let updatedOrder;

    db.exec('BEGIN');
    try {
      payment = paymentRepository.create({
        id: generatePaymentId(),
        orderId: order.id,
        gateway: charge.gateway,
        mode: charge.mode,
        method,
        externalId: charge.externalId,
        idempotencyKey: idempotencyKey || null,
        amountCents: order.amountCents,
        status: 'pending',
        pixCode: charge.pixCode,
        checkoutUrl: charge.checkoutUrl,
        expiresAt: charge.expiresAt,
      });

      updatedOrder = orderRepository.updateStatus(order.id, 'awaiting_payment');
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return {
      payment,
      order: updatedOrder,
      idempotentReplay: false,
    };
  },

  getPaymentById(paymentId) {
    const payment = paymentRepository.findById(paymentId);
    if (!payment) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Transação de pagamento não encontrada.');
    }
    return payment;
  },

  simulateWebhook({ paymentId, outcome, failureReason }) {
    if (env.paymentMode !== 'simulation') {
      throw new AppError(
        403,
        'SIMULATION_DISABLED',
        'A simulação manual de webhook está disponível apenas quando PAYMENT_MODE=simulation.'
      );
    }

    const payment = paymentRepository.findById(paymentId);
    if (!payment) {
      throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Transação de pagamento não encontrada.');
    }

    const eventPayload = simulationGateway.buildSimulatedWebhookEvent({
      externalId: payment.externalId,
      outcome,
      failureReason,
    });
    const rawBody = JSON.stringify(eventPayload);
    const signature = simulationGateway.signWebhookPayload(rawBody);

    return webhookService.processWebhook({
      rawBody,
      signature,
      body: eventPayload,
    });
  },
};
