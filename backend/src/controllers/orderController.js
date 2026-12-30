import { orderService } from '../services/orderService.js';
import { createOrderSchema, listOrdersQuerySchema } from '../validators/schemas.js';

export const orderController = {
  list(req, res) {
    const query = listOrdersQuerySchema.parse(req.query);
    const result = orderService.listOrders(query);
    res.json(result);
  },

  create(req, res) {
    const payload = createOrderSchema.parse(req.body);
    const order = orderService.createOrder(payload);
    res.status(201).json(order);
  },

  getById(req, res) {
    const order = orderService.getOrderById(req.params.id);
    res.json(order);
  },

  cancel(req, res) {
    const order = orderService.cancelOrder(req.params.id);
    res.json(order);
  },
};
