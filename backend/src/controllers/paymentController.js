import { paymentService } from '../services/paymentService.js';
import { createPaymentSchema, simulateWebhookSchema } from '../validators/schemas.js';

export const paymentController = {
  async initiate(req, res, next) {
    try {
      const payload = createPaymentSchema.parse(req.body || {});
      const idempotencyKey = req.header('Idempotency-Key')?.trim() || undefined;

      const result = await paymentService.initiatePayment({
        orderId: req.params.id,
        method: payload.method,
        idempotencyKey,
      });

      const statusCode = result.idempotentReplay ? 200 : 201;
      res.status(statusCode).json({
        payment: result.payment,
        order: result.order,
        idempotentReplay: result.idempotentReplay,
      });
    } catch (error) {
      next(error);
    }
  },

  getById(req, res) {
    const payment = paymentService.getPaymentById(req.params.id);
    res.json(payment);
  },

  simulateWebhook(req, res) {
    const payload = simulateWebhookSchema.parse(req.body || {});
    const result = paymentService.simulateWebhook({
      paymentId: req.params.id,
      outcome: payload.outcome,
      failureReason: payload.failureReason,
    });

    res.json({
      simulated: true,
      eventId: result.eventId,
      payment: result.payment,
      order: result.order,
    });
  },
};
