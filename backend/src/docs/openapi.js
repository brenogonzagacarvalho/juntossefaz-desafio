export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Catálogo Digital + WhatsApp — API de Checkout',
    version: '1.0.0',
    description:
      'API REST do desafio técnico Full Stack Júnior. Gerencia catálogo de serviços digitais, criação de pedidos com cálculo de valor no backend, iniciação de pagamentos com idempotência, controle de estados e recebimento de webhooks assinados (HMAC-SHA256).',
  },
  servers: [
    {
      url: '/',
      description: 'Servidor atual',
    },
    {
      url: 'http://localhost:3001',
      description: 'Servidor local padrão',
    },
  ],
  tags: [
    { name: 'Sistema', description: 'Saúde e status da API' },
    { name: 'Produtos', description: 'Catálogo de planos e serviços digitais' },
    { name: 'Pedidos', description: 'Criação, listagem, consulta e cancelamento de pedidos' },
    { name: 'Pagamentos', description: 'Iniciação de cobranças e consulta de transações' },
    { name: 'Webhooks', description: 'Notificações assinadas do gateway e simulador de testes' },
  ],
  components: {
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string', example: 'Informe um endereço de e-mail válido.' },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    field: { type: 'string', example: 'customerEmail' },
                    message: { type: 'string', example: 'Informe um endereço de e-mail válido.' },
                  },
                },
              },
            },
          },
        },
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          slug: { type: 'string', example: 'catalogo-whatsapp-organizado' },
          name: { type: 'string', example: 'Catálogo Digital + WhatsApp Organizado' },
          tagline: { type: 'string', example: 'O pacote mais escolhido por pequenos negócios' },
          description: { type: 'string' },
          features: { type: 'array', items: { type: 'string' } },
          deliveryDays: { type: 'integer', example: 5 },
          priceCents: { type: 'integer', example: 59000 },
          price: { type: 'number', example: 590 },
          featured: { type: 'boolean', example: true },
          active: { type: 'boolean', example: true },
        },
      },
      Payment: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'PAY-9F1C2A4B' },
          orderId: { type: 'string', example: 'ORD-4A8E1B2C' },
          gateway: { type: 'string', example: 'simulation' },
          mode: { type: 'string', enum: ['simulation', 'sandbox'], example: 'simulation' },
          method: { type: 'string', enum: ['pix', 'credit_card'], example: 'pix' },
          externalId: { type: 'string', example: 'sim_tx_0a1b2c3d4e5f6a7b' },
          idempotencyKey: { type: 'string', nullable: true },
          amountCents: { type: 'integer', example: 59000 },
          amount: { type: 'number', example: 590 },
          status: { type: 'string', enum: ['pending', 'paid', 'failed', 'canceled'] },
          pixCode: { type: 'string', nullable: true },
          checkoutUrl: { type: 'string', nullable: true },
          failureReason: { type: 'string', nullable: true },
          expiresAt: { type: 'string', format: 'date-time', nullable: true },
          paidAt: { type: 'string', format: 'date-time', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'ORD-4A8E1B2C' },
          productId: { type: 'integer', example: 2 },
          productName: { type: 'string', example: 'Catálogo Digital + WhatsApp Organizado' },
          customerName: { type: 'string', example: 'Mariana Alves' },
          customerEmail: { type: 'string', example: 'mariana@doceriacentral.com.br' },
          customerPhone: { type: 'string', example: '85998765432' },
          customerDocument: { type: 'string', example: '52998224725' },
          businessName: { type: 'string', nullable: true, example: 'Doceria Central' },
          amountCents: { type: 'integer', example: 59000 },
          amount: { type: 'number', example: 590 },
          currency: { type: 'string', example: 'BRL' },
          status: {
            type: 'string',
            enum: ['pending', 'awaiting_payment', 'paid', 'failed', 'canceled'],
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          latestPayment: { $ref: '#/components/schemas/Payment', nullable: true },
          payments: {
            type: 'array',
            items: { $ref: '#/components/schemas/Payment' },
          },
        },
      },
      CreateOrderRequest: {
        type: 'object',
        required: ['productId', 'customerName', 'customerEmail', 'customerPhone', 'customerDocument'],
        properties: {
          productId: { type: 'integer', example: 2 },
          customerName: { type: 'string', example: 'Mariana Alves' },
          customerEmail: { type: 'string', format: 'email', example: 'mariana@doceriacentral.com.br' },
          customerPhone: { type: 'string', example: '85998765432' },
          customerDocument: { type: 'string', example: '52998224725' },
          businessName: { type: 'string', example: 'Doceria Central' },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Verifica saúde da API e modo de pagamento ativo',
        responses: {
          200: { description: 'Serviço operacional' },
        },
      },
    },
    '/api/products': {
      get: {
        tags: ['Produtos'],
        summary: 'Lista os planos ativos do Catálogo Digital + WhatsApp',
        responses: {
          200: {
            description: 'Lista de serviços',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: { type: 'array', items: { $ref: '#/components/schemas/Product' } },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/products/{id}': {
      get: {
        tags: ['Produtos'],
        summary: 'Retorna detalhes de um serviço específico',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } },
        ],
        responses: {
          200: {
            description: 'Serviço encontrado',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } },
          },
          404: { description: 'Serviço não encontrado' },
        },
      },
    },
    '/api/orders': {
      get: {
        tags: ['Pedidos'],
        summary: 'Lista pedidos com filtro opcional por status e paginação',
        parameters: [
          {
            name: 'status',
            in: 'query',
            schema: { type: 'string', enum: ['pending', 'awaiting_payment', 'paid', 'failed', 'canceled'] },
          },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20, minimum: 1, maximum: 50 } },
          { name: 'offset', in: 'query', schema: { type: 'integer', default: 0, minimum: 0 } },
        ],
        responses: {
          200: { description: 'Lista paginada de pedidos' },
        },
      },
      post: {
        tags: ['Pedidos'],
        summary: 'Cria um novo pedido com preço calculado exclusivamente no backend',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateOrderRequest' },
            },
          },
        },
        responses: {
          201: {
            description: 'Pedido criado no estado pending',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Order' } } },
          },
          400: {
            description: 'Erro de validação',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          404: { description: 'Produto não encontrado' },
        },
      },
    },
    '/api/orders/{id}': {
      get: {
        tags: ['Pedidos'],
        summary: 'Consulta um pedido e o histórico de tentativas de pagamento',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: {
            description: 'Detalhes do pedido',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Order' } } },
          },
          404: { description: 'Pedido não encontrado' },
        },
      },
    },
    '/api/orders/{id}/cancel': {
      post: {
        tags: ['Pedidos'],
        summary: 'Cancela um pedido ainda não pago',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Pedido cancelado' },
          404: { description: 'Pedido não encontrado' },
          409: { description: 'Transição de estado não permitida (ex.: pedido já pago)' },
        },
      },
    },
    '/api/orders/{id}/payments': {
      post: {
        tags: ['Pagamentos'],
        summary: 'Inicia uma cobrança para o pedido (suporta Idempotency-Key)',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          {
            name: 'Idempotency-Key',
            in: 'header',
            required: false,
            description: 'Chave única enviada pelo cliente para evitar cobranças duplicadas em retentativas de rede.',
            schema: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' },
          },
        ],
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  method: { type: 'string', enum: ['pix', 'credit_card'], default: 'pix' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Cobrança iniciada no estado pending' },
          200: { description: 'Resposta idempotente de uma cobrança já criada com a mesma Idempotency-Key' },
          404: { description: 'Pedido não encontrado' },
          409: { description: 'Pedido já pago, cancelado ou com cobrança pendente' },
        },
      },
    },
    '/api/payments/{id}': {
      get: {
        tags: ['Pagamentos'],
        summary: 'Consulta o estado atual de uma transação',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: {
            description: 'Transação encontrada',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Payment' } } },
          },
          404: { description: 'Transação não encontrada' },
        },
      },
    },
    '/api/webhooks/payment': {
      post: {
        tags: ['Webhooks'],
        summary: 'Recebe notificação assíncrona de status de pagamento assinada com HMAC-SHA256',
        parameters: [
          {
            name: 'X-Webhook-Signature',
            in: 'header',
            required: true,
            description: 'Assinatura HMAC-SHA256 do payload bruto no formato sha256=<hex>.',
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['eventId', 'eventType', 'externalId'],
                properties: {
                  eventId: { type: 'string', example: 'evt_a1b2c3d4' },
                  eventType: {
                    type: 'string',
                    enum: ['payment.paid', 'payment.failed', 'payment.canceled'],
                  },
                  externalId: { type: 'string', example: 'sim_tx_0a1b2c3d4e5f6a7b' },
                  failureReason: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Evento processado (ou ignorado de forma idempotente se duplicado)' },
          401: { description: 'Assinatura HMAC inválida ou ausente' },
          404: { description: 'Transação não encontrada' },
          409: { description: 'Transição de estado inválida' },
        },
      },
    },
    '/api/payments/{id}/simulate-webhook': {
      post: {
        tags: ['Webhooks'],
        summary: 'Dispara um webhook assinado simulado (somente em PAYMENT_MODE=simulation)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['outcome'],
                properties: {
                  outcome: { type: 'string', enum: ['paid', 'failed', 'canceled'] },
                  failureReason: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Webhook simulado assinado e processado pelo pipeline oficial' },
          403: { description: 'Indisponível fora do modo simulation' },
          404: { description: 'Transação não encontrada' },
          409: { description: 'Transação/pedido já finalizado' },
        },
      },
    },
  },
};
