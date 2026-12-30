import { AppError } from '../middlewares/errorHandler.js';
import { productRepository } from '../repositories/productRepository.js';

export const productController = {
  list(_req, res) {
    const products = productRepository.findAllActive();
    res.json({ items: products });
  },

  getById(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'INVALID_PRODUCT_ID', 'Identificador de serviço inválido.');
    }

    const product = productRepository.findById(id);
    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Serviço não encontrado.');
    }

    res.json(product);
  },
};
