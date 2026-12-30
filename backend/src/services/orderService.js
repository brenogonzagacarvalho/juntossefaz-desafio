import crypto from 'node:crypto';
import db from '../db/database.js';
import { AppError } from '../middlewares/errorHandler.js';
import { productRepository } from '../repositories/productRepository.js';
import { orderRepository } from '../repositories/orderRepository.js';
import { paymentRepository } from '../repositories/paymentRepository.js';
import { assertOrderTransition } from './orderStateMachine.js';

function generateOrderId() {
  return `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export const orderService = {
  createOrder(input) {
    const product = productRepository.findById(input.productId);
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'O serviço selecionado não foi encontrado.');
    }

    const order = orderRepository.create({
      id: generateOrderId(),
      productId: product.id,
      productName: product.name,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      customerDocument: input.customerDocument,
      businessName: input.businessName ?? null,
      amountCents: product.priceCents,
      currency: 'BRL',
      status: 'pending',
    });

    return {
      ...order,
      payments: [],
      latestPayment: null,
    };
  },

  getOrderById(orderId) {
    const order = orderRepository.findById(orderId);
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Pedido não encontrado.');
    }

    const payments = paymentRepository.findByOrderId(order.id);
    return {
      ...order,
      payments,
      latestPayment: payments[0] || null,
    };
  },

  listOrders({ status, limit, offset }) {
    const orders = orderRepository.findAll({ status, limit, offset });
    const total = orderRepository.count({ status });

    const items = orders.map((order) => {
      const payments = paymentRepository.findByOrderId(order.id);
      return {
        ...order,
        latestPayment: payments[0] || null,
      };
    });

    return {
      items,
      pagination: {
        total,
        limit,
        offset,
      },
    };
  },

  cancelOrder(orderId) {
    const order = orderRepository.findById(orderId);
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Pedido não encontrado.');
    }

    if (order.status === 'canceled') {
      return this.getOrderById(order.id);
    }

    assertOrderTransition(order.status, 'canceled');

    const pendingPayment = paymentRepository.findPendingByOrderId(order.id);

    db.exec('BEGIN');
    try {
      if (pendingPayment) {
        paymentRepository.updateStatus(pendingPayment.id, {
          status: 'canceled',
          failureReason: 'Pedido cancelado pelo cliente antes da confirmação.',
        });
      }
      orderRepository.updateStatus(order.id, 'canceled');
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }

    return this.getOrderById(order.id);
  },
};
