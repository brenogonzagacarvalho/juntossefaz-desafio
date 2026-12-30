import { webhookService } from '../services/webhookService.js';

export const webhookController = {
  handlePaymentWebhook(req, res) {
    const signature = req.header('X-Webhook-Signature');
    const result = webhookService.processWebhook({
      rawBody: req.rawBody,
      signature,
      body: req.body,
    });

    res.status(200).json({
      received: true,
      duplicate: result.duplicate,
      eventId: result.eventId,
      payment: result.payment,
      order: result.order,
    });
  },
};
