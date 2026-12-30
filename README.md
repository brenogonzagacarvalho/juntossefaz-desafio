# CatálogoZap — Catálogo Digital + WhatsApp Organizado

Aplicação web Full Stack de checkout desenvolvida para o **Desafio Técnico de Desenvolvedor(a) Full Stack Júnior**.

A plataforma simula a contratação online de pacotes de **Catálogo Digital + WhatsApp Organizado** voltados a pequenos negócios locais, cobrindo todo o ciclo de compra: vitrine responsiva de planos, formulário de checkout validado, criação de pedido com preço calculado no backend, iniciação de cobrança com idempotência, recebimento de webhook assinado (HMAC-SHA256), controle rígido de estados e consulta/histórico de transações.

---

## Sumário

1. [Tecnologias utilizadas](#tecnologias-utilizadas)
2. [Arquitetura e organização do projeto](#arquitetura-e-organização-do-projeto)
3. [Instalação e execução](#instalação-e-execução)
4. [Banco de dados](#banco-de-dados)
5. [Variáveis de ambiente](#variáveis-de-ambiente)
6. [Gateway de pagamento e simulação documentada](#gateway-de-pagamento-e-simulação-documentada)
7. [Documentação da API e exemplos](#documentação-da-api-e-exemplos)
8. [Testes automatizados](#testes-automatizados)
9. [Uso de inteligência artificial](#uso-de-inteligência-artificial)
10. [Ambiente hospedado](#ambiente-hospedado)

---

## Tecnologias utilizadas

### Frontend
- **Vue 3** (Composition API com `<script setup>`)
- **TypeScript** (`strict: true`)
- **Vite** (dev server com proxy para `/api` e `/api-docs`)
- **CSS3 moderno** (mobile-first, responsivo para celular, tablet e desktop, sem dependências pesadas)

### Backend
- **Node.js 22+** (ES Modules, `node:sqlite`, `node:crypto`, `node:test`)
- **Express 4**
- **Zod** (validação estruturada de payloads, e-mail, telefone com DDD e dígitos verificadores de CPF/CNPJ)
- **Helmet** e **CORS** configurável
- **Swagger UI (`swagger-ui-express`)** com especificação **OpenAPI 3.0.3**

### Persistência
- **SQLite** usando o módulo nativo `node:sqlite` (`DatabaseSync`), sem exigir instalação de banco externo para avaliação local.

---

## Arquitetura e organização do projeto

O projeto foi estruturado com separação clara entre frontend, backend, persistência e camada de pagamento:

```text
juntossefaz-desafio/
├── backend/
│   ├── src/
│   │   ├── config/          # Carregamento e leitura segura de variáveis de ambiente
│   │   ├── controllers/     # Camada HTTP (parse da requisição e resposta)
│   │   ├── db/              # schema.sql, inicialização SQLite e seeds idempotentes
│   │   ├── docs/            # Especificação OpenAPI 3.0.3 (Swagger)
│   │   ├── middlewares/     # Logs estruturados em JSON e tratamento centralizado de erros
│   │   ├── repositories/    # Acesso isolado ao SQLite (products, orders, payments, webhook_events)
│   │   ├── routes/          # Definição das rotas /api/*
│   │   ├── services/        # Regras de negócio, máquina de estados e camada de pagamento
│   │   │   └── payment/     # Factory/Adapter de gateway (isolando modo simulação e futuro sandbox)
│   │   ├── validators/      # Schemas Zod e validação de CPF/CNPJ
│   │   ├── app.js           # Configuração do Express, Helmet, CORS, Swagger e rotas
│   │   └── server.js        # Inicialização do servidor HTTP
│   ├── test/
│   │   └── api.test.js      # Testes automatizados de integração e regras de segurança
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # SimulationBanner, ProductCatalog, CheckoutForm, PaymentTracker, OrderLookup
│   │   ├── services/        # Cliente HTTP tipado (api.ts) com Idempotency-Key
│   │   ├── types/           # Tipos TypeScript do domínio
│   │   ├── utils/           # Formatação BRL, máscaras de telefone/CPF/CNPJ e metadados de status
│   │   ├── App.vue          # Orquestração das etapas e navegação
│   │   └── style.css        # Sistema visual responsivo
│   └── index.html
├── scripts/
│   └── dev.mjs              # Inicializa backend e frontend juntos sem dependência extra
└── package.json
```

### Decisões técnicas principais
- **Preço sempre no backend:** o frontend envia apenas `productId`. O backend consulta o catálogo no SQLite e define `amountCents` no pedido, impedindo adulteração de valores.
- **Separação entre Pedido e Pagamento:** um pedido (`orders`) pode possuir múltiplas tentativas em `payments`, permitindo retentativa limpa caso um pagamento seja recusado.
- **Máquina de estados rígida (`orderStateMachine.js`):**
  - `pending` → `awaiting_payment` | `canceled`
  - `awaiting_payment` → `paid` | `failed` | `canceled`
  - `failed` → `awaiting_payment` (retentativa) | `canceled`
  - `paid` e `canceled` são **estados terminais** — qualquer tentativa de pagar novamente ou cancelar um pedido já pago retorna `409 Conflict`.
- **Segurança em Webhooks:** todas as notificações em `POST /api/webhooks/payment` exigem assinatura `X-Webhook-Signature` (`HMAC-SHA256` validada com `crypto.timingSafeEqual`) e deduplicação via tabela `webhook_events`.

---

## Instalação e execução

### Pré-requisitos
- **Node.js 22.5+** (testado em Node `v26.13.1`)
- **npm 10+**

### 1. Clonar o repositório e instalar dependências
```bash
git clone https://github.com/brenogonzagacarvalho/juntossefaz-desafio.git
cd juntossefaz-desafio
npm run install:all
```

### 2. Configurar variáveis de ambiente (opcional em modo simulação)
```bash
cp backend/.env.example backend/.env
```
*(No Windows PowerShell: `Copy-Item backend\.env.example backend\.env`)*

### 3. Rodar backend e frontend juntos
```bash
npm run dev
```

Ou, se preferir rodar em terminais separados:
```bash
# Terminal 1 — API (http://localhost:3001)
npm run dev:backend

# Terminal 2 — Interface Vue (http://localhost:5173)
npm run dev:frontend
```

### Endereços locais
- **Frontend (aplicação web):** `http://localhost:5173`
- **API REST:** `http://localhost:3001/api`
- **Documentação Swagger UI:** `http://localhost:3001/api-docs` (também acessível via `http://localhost:5173/api-docs`)
- **Especificação OpenAPI (JSON):** `http://localhost:3001/api-docs.json`

### Build de produção do frontend
```bash
npm run build
```

---

## Banco de dados

O banco **SQLite** é inicializado automaticamente na primeira execução do backend em `backend/data/database.db` (ou no caminho configurado em `DB_PATH`).

- O DDL completo está em [`backend/src/db/schema.sql`](backend/src/db/schema.sql) com `PRAGMA foreign_keys = ON` e constraints `CHECK` para os estados válidos.
- As tabelas criadas automaticamente são:
  - `products` — catálogo inicial com os 3 planos do *Catálogo Digital + WhatsApp* (inseridos via `INSERT OR IGNORE`).
  - `orders` — pedidos com dados do cliente, snapshot do produto/valor e estado atual.
  - `payments` — tentativas de pagamento vinculadas ao pedido, com `external_id`, `idempotency_key`, método (`pix` ou `credit_card`), código Pix simulado e motivo de falha.
  - `webhook_events` — histórico e deduplicação de eventos de webhook processados.
- Nos testes automatizados, o banco roda 100% em memória (`DB_PATH=:memory:`).

---

## Variáveis de ambiente

Modelo disponível em [`backend/.env.example`](backend/.env.example) (sem segredos reais):

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3001` | Porta HTTP do servidor Express |
| `FRONTEND_URL` | `http://localhost:5173` | Origem permitida no CORS (aceita lista separada por vírgula) |
| `DB_PATH` | `./data/database.db` | Caminho do arquivo SQLite (ou `:memory:` nos testes) |
| `PAYMENT_MODE` | `simulation` | Modo do módulo de pagamento (`simulation` ou `sandbox`) |
| `PAYMENT_WEBHOOK_SECRET` | `dev-webhook-secret-change-me` | Segredo privado usado para assinar e validar webhooks via HMAC-SHA256 |
| `PAYMENT_EXPIRATION_MINUTES` | `30` | Tempo de expiração de uma cobrança Pix gerada |
| `PAYMENT_GATEWAY_PROVIDER` | *(comentado)* | Provedor reservado para integração futura em sandbox (`juntossefaz` ou `pagsmile`) |
| `PAYMENT_GATEWAY_BASE_URL` | *(comentado)* | URL base do sandbox externo quando `PAYMENT_MODE=sandbox` |
| `PAYMENT_GATEWAY_API_KEY` | *(comentado)* | Chave privada do gateway externo (nunca exposta no frontend) |

---

## Gateway de pagamento e simulação documentada

### Por que foi utilizada simulação identificada
Seguindo a Seção 3 do edital:
1. Ao analisar as duas opções listadas (**Juntos Se Faz** e **Pagsmile**), o ambiente de testes da Juntos Se Faz não oferece credenciais abertas de sandbox sem acesso restrito/potencial cobrança, e a Pagsmile exige processo comercial de onboarding manual para liberação de credenciais de homologação.
2. Para não expor dados financeiros pessoais nem depender de aprovação externa dentro do prazo, o projeto implementa uma **simulação claramente identificada (`PAYMENT_MODE=simulation`)**, conforme expressamente autorizado no edital.

### Como o fluxo de pagamento funciona (sem atalhos inseguros)
Mesmo em modo simulação, a arquitetura reproduz o ciclo real de um gateway de pagamentos:
1. **Sinalização clara:** a interface exibe um aviso permanente no topo (`SimulationBanner`) e um painel dedicado de simulação.
2. **Isolamento no backend:** toda lógica de pagamento está encapsulada em `backend/src/services/payment/` (`gatewayFactory.js` + `simulationGateway.js`), pronta para receber um adapter real em `PAYMENT_MODE=sandbox` sem alterar controllers nem frontend.
3. **Iniciação pendente + Idempotência:** `POST /api/orders/:id/payments` aceita o header `Idempotency-Key`, cria a cobrança como `pending` (gerando código Pix fictício e data de expiração) e altera o pedido para `awaiting_payment`. **O frontend nunca aprova um pedido diretamente.**
4. **Confirmação via Webhook assinado:** a mudança para `paid`, `failed` ou `canceled` ocorre exclusivamente pelo pipeline `POST /api/webhooks/payment`, que valida a assinatura `X-Webhook-Signature` (`HMAC-SHA256`) e garante idempotência do evento. Na tela de acompanhamento, os botões de simulação acionam `POST /api/payments/:id/simulate-webhook` (habilitado **apenas** quando `PAYMENT_MODE=simulation`), que faz o backend gerar um evento assinado com o segredo do `.env` e passá-lo pelo mesmo serviço oficial de webhook.

---

## Documentação da API e exemplos

A documentação interativa completa está disponível via Swagger UI em **`GET /api-docs`** (e o JSON OpenAPI 3.0 em **`GET /api-docs.json`**).

### Resumo das rotas

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/health` | Status da API e modo de pagamento ativo |
| `GET` | `/api/products` | Lista os 3 planos do Catálogo Digital + WhatsApp |
| `GET` | `/api/products/:id` | Detalhes de um plano |
| `GET` | `/api/orders` | Lista pedidos com filtros (`?status=&limit=&offset=`) |
| `POST` | `/api/orders` | Cria pedido `pending` validando dados e calculando preço no backend |
| `GET` | `/api/orders/:id` | Consulta pedido e histórico completo de transações |
| `POST` | `/api/orders/:id/cancel` | Cancela pedido ainda não pago |
| `POST` | `/api/orders/:id/payments` | Inicia pagamento (`pix` ou `credit_card`) com `Idempotency-Key` |
| `GET` | `/api/payments/:id` | Consulta detalhes de uma transação |
| `POST` | `/api/webhooks/payment` | Recebe callback assinado (`X-Webhook-Signature`) do gateway |
| `POST` | `/api/payments/:id/simulate-webhook` | Dispara webhook assinado simulado (somente em `PAYMENT_MODE=simulation`) |

### Exemplos de requisição e resposta

#### 1. Criar pedido (`POST /api/orders`)
Requisição:
```json
{
  "productId": 2,
  "customerName": "Mariana Alves",
  "customerEmail": "mariana@doceriacentral.com.br",
  "customerPhone": "85998765432",
  "customerDocument": "52998224725",
  "businessName": "Doceria Central"
}
```

Resposta (`201 Created`):
```json
{
  "id": "ORD-4A8E1B2C",
  "productId": 2,
  "productName": "Catálogo Digital + WhatsApp Organizado",
  "customerName": "Mariana Alves",
  "customerEmail": "mariana@doceriacentral.com.br",
  "customerPhone": "85998765432",
  "customerDocument": "52998224725",
  "businessName": "Doceria Central",
  "amountCents": 59000,
  "amount": 590,
  "currency": "BRL",
  "status": "pending",
  "payments": [],
  "latestPayment": null
}
```

#### 2. Iniciar pagamento (`POST /api/orders/ORD-4A8E1B2C/payments`)
Headers: `Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000`

Requisição:
```json
{
  "method": "pix"
}
```

Resposta (`201 Created`):
```json
{
  "payment": {
    "id": "PAY-9F1C2A4B",
    "orderId": "ORD-4A8E1B2C",
    "gateway": "simulation",
    "mode": "simulation",
    "method": "pix",
    "externalId": "sim_tx_0a1b2c3d4e5f6a7b",
    "amount": 590,
    "status": "pending",
    "pixCode": "00020126580014BR.GOV.BCB.PIX..."
  },
  "order": {
    "id": "ORD-4A8E1B2C",
    "status": "awaiting_payment"
  },
  "idempotentReplay": false
}
```

#### 3. Simular retorno de webhook (`POST /api/payments/PAY-9F1C2A4B/simulate-webhook`)
Requisição:
```json
{
  "outcome": "paid"
}
```

Resposta (`200 OK`):
```json
{
  "simulated": true,
  "eventId": "evt_7e2d1c9a4b8f0123",
  "payment": {
    "id": "PAY-9F1C2A4B",
    "status": "paid"
  },
  "order": {
    "id": "ORD-4A8E1B2C",
    "status": "paid"
  }
}
```

---

## Testes automatizados

Execute a suíte de integração do backend com:

```bash
npm test
```

O que é verificado em [`backend/test/api.test.js`](backend/test/api.test.js):
- Healthcheck e listagem dos 3 serviços no catálogo;
- Validação de payload (`400`), rejeição de CPF inválido e produto inexistente (`404`);
- Proteção contra adulteração de preço/status enviados pelo frontend;
- Fluxo Pix completo com `Idempotency-Key` (criação `201` + replay idempotente `200`);
- Bloqueio de webhook sem assinatura HMAC válida (`401`) e deduplicação de eventos repetidos;
- Bloqueio de transições inválidas na máquina de estados (`409` ao tentar pagar ou cancelar pedido já pago, ou pagar pedido cancelado);
- Fluxo de falha seguido de retentativa com histórico de tentativas preservado;
- Filtro de pedidos por status e exposição da especificação OpenAPI em `/api-docs.json`.

---

## Uso de inteligência artificial

Conforme solicitado na Seção 8 do edital, o uso de IA neste projeto é documentado abaixo com transparência:

- **Ferramentas utilizadas e etapas:**
  - **Muse** (etapa inicial): apoio no levantamento de escopo e criação do protótipo inicial (MVP de 1 produto em Vue 3 + Express + SQLite).
  - **Antigravity (assistente de código com IA)** (etapas de organização, refatoração e qualidade): apoio no planejamento do plano de entrega por critérios do edital, reestruturação do backend em camadas, modelagem das 4 tabelas SQLite, implementação do padrão de webhook assinado + idempotência, componentização responsiva do frontend em Vue 3 + TypeScript, criação da especificação OpenAPI e expansão dos testes automatizados.
- **Finalidade do uso:** acelerar a estruturação repetitiva (boilerplate de rotas, schemas Zod, especificação OpenAPI e CSS responsivo) e revisar potenciais falhas de segurança no fluxo de pagamento (como impedir aprovações diretas vindas do navegador e evitar cobranças duplicadas).
- **Como o código foi revisado, validado e testado:**
  - Revisão manual do domínio, das rotas e das decisões de escopo (escolha do tema *Catálogo Digital + WhatsApp*, manutenção da stack Vue 3 + Express + SQLite e justificativa da simulação identificada);
  - Verificação estática de tipos e build de produção no frontend (`vue-tsc --noEmit && vite build`);
  - Execução da suíte automatizada de testes de integração (`npm test`) cobrindo fluxos de sucesso, falha, retentativa, cancelamento, idempotência e segurança de webhook;
  - Validação ponta a ponta da aplicação rodando localmente (frontend + API + Swagger UI).

---

## Ambiente hospedado

- **Execução principal:** local (seguindo as instruções acima, sem necessidade de credenciais ou banco externo).
- **Links hospedados:** *não aplicável no momento (aplicação entregue para execução local simplificada via `npm run install:all && npm run dev`).*
