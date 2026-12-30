import { Router } from 'express';
import { env } from '../config/env.js';
import { productController } from '../controllers/productController.js';
import { orderController } from '../controllers/orderController.js';
import { paymentController } from '../controllers/paymentController.js';
import { webhookController } from '../controllers/webhookController.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'catalogo-whatsapp-checkout-api',
    paymentMode: env.paymentMode,
    timestamp: new Date().toISOString(),
  });
});

router.get('/products', productController.list);
router.get('/products/:id', productController.getById);

router.get('/orders', orderController.list);
router.post('/orders', orderController.create);
router.get('/orders/:id', orderController.getById);
router.post('/orders/:id/cancel', orderController.cancel);
router.post('/orders/:id/payments', paymentController.initiate);

router.get('/payments/:id', paymentController.getById);
router.post('/payments/:id/simulate-webhook', paymentController.simulateWebhook);

router.post('/webhooks/payment', webhookController.handlePaymentWebhook);

export default router;
