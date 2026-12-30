<script setup lang="ts">
import { onMounted, ref } from 'vue';
import SimulationBanner from './components/SimulationBanner.vue';
import ProductCatalog from './components/ProductCatalog.vue';
import CheckoutForm from './components/CheckoutForm.vue';
import PaymentTracker from './components/PaymentTracker.vue';
import OrderLookup from './components/OrderLookup.vue';
import { api, ApiError, createIdempotencyKey } from './services/api';
import type {
  CreateOrderPayload,
  Order,
  PaymentMethod,
  Product,
  ValidationIssue,
} from './types/checkout';

type ViewMode = 'catalog' | 'checkout' | 'tracker' | 'orders';

const view = ref<ViewMode>('catalog');
const paymentMode = ref<'simulation' | 'sandbox'>('simulation');

const products = ref<Product[]>([]);
const loadingProducts = ref(true);
const productsError = ref('');

const selectedProduct = ref<Product | null>(null);
const activeOrder = ref<Order | null>(null);

const submittingCheckout = ref(false);
const checkoutError = ref('');
const checkoutFieldErrors = ref<ValidationIssue[]>([]);

const trackerBusy = ref(false);
const trackerError = ref('');
const trackerFeedback = ref('');

async function loadInitialData() {
  loadingProducts.value = true;
  productsError.value = '';
  try {
    const [health, list] = await Promise.all([api.getHealth(), api.getProducts()]);
    paymentMode.value = health.paymentMode;
    products.value = list;
  } catch (err) {
    productsError.value =
      err instanceof ApiError
        ? err.message
        : 'Não foi possível conectar ao servidor da API.';
  } finally {
    loadingProducts.value = false;
  }
}

function handleSelectProduct(product: Product) {
  selectedProduct.value = product;
  checkoutError.value = '';
  checkoutFieldErrors.value = [];
  view.value = 'checkout';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function handleCheckoutSubmit(payload: {
  order: CreateOrderPayload;
  method: PaymentMethod;
}) {
  submittingCheckout.value = true;
  checkoutError.value = '';
  checkoutFieldErrors.value = [];
  trackerError.value = '';
  trackerFeedback.value = '';

  try {
    const createdOrder = await api.createOrder(payload.order);
    const idempotencyKey = createIdempotencyKey();
    await api.initiatePayment(createdOrder.id, payload.method, idempotencyKey);
    activeOrder.value = await api.getOrder(createdOrder.id);
    trackerFeedback.value =
      'Pedido criado e cobrança iniciada! Acompanhe o status ou use o simulador de webhook abaixo.';
    view.value = 'tracker';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    if (err instanceof ApiError) {
      checkoutError.value = err.message;
      checkoutFieldErrors.value = err.details || [];
    } else {
      checkoutError.value = 'Erro inesperado ao iniciar o pagamento.';
    }
  } finally {
    submittingCheckout.value = false;
  }
}

async function handleRefreshOrder() {
  if (!activeOrder.value) return;
  trackerBusy.value = true;
  trackerError.value = '';
  try {
    activeOrder.value = await api.getOrder(activeOrder.value.id);
    trackerFeedback.value = 'Status atualizado com sucesso a partir da API.';
  } catch (err) {
    trackerError.value = err instanceof ApiError ? err.message : 'Erro ao consultar status.';
  } finally {
    trackerBusy.value = false;
  }
}

async function handleSimulateOutcome(payload: {
  paymentId: string;
  outcome: 'paid' | 'failed' | 'canceled';
}) {
  if (!activeOrder.value) return;
  trackerBusy.value = true;
  trackerError.value = '';
  trackerFeedback.value = '';

  try {
    const result = await api.simulateWebhook(payload.paymentId, payload.outcome);
    activeOrder.value = await api.getOrder(activeOrder.value.id);
    trackerFeedback.value = `Webhook assinado (${result.eventId}) processado com sucesso no backend.`;
  } catch (err) {
    trackerError.value =
      err instanceof ApiError ? err.message : 'Erro ao simular retorno do gateway.';
  } finally {
    trackerBusy.value = false;
  }
}

async function handleRetryPayment(method: PaymentMethod) {
  if (!activeOrder.value) return;
  trackerBusy.value = true;
  trackerError.value = '';
  trackerFeedback.value = '';

  try {
    await api.initiatePayment(activeOrder.value.id, method, createIdempotencyKey());
    activeOrder.value = await api.getOrder(activeOrder.value.id);
    trackerFeedback.value = 'Nova tentativa de pagamento iniciada para este pedido.';
  } catch (err) {
    trackerError.value =
      err instanceof ApiError ? err.message : 'Não foi possível iniciar nova tentativa.';
  } finally {
    trackerBusy.value = false;
  }
}

async function handleCancelOrder() {
  if (!activeOrder.value) return;
  trackerBusy.value = true;
  trackerError.value = '';
  trackerFeedback.value = '';

  try {
    activeOrder.value = await api.cancelOrder(activeOrder.value.id);
    trackerFeedback.value = 'Pedido cancelado com sucesso.';
  } catch (err) {
    trackerError.value =
      err instanceof ApiError ? err.message : 'Não foi possível cancelar o pedido.';
  } finally {
    trackerBusy.value = false;
  }
}

function handleOpenOrder(order: Order) {
  activeOrder.value = order;
  trackerError.value = '';
  trackerFeedback.value = '';
  view.value = 'tracker';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handleStartNew() {
  selectedProduct.value = null;
  activeOrder.value = null;
  checkoutError.value = '';
  checkoutFieldErrors.value = [];
  trackerError.value = '';
  trackerFeedback.value = '';
  view.value = 'catalog';
}

onMounted(loadInitialData);
</script>

<template>
  <div class="app-shell">
    <SimulationBanner :payment-mode="paymentMode" />

    <header class="site-header">
      <div class="container site-header__inner">
        <button type="button" class="brand" @click="handleStartNew">
          <span class="brand__mark" aria-hidden="true">CZ</span>
          <span class="brand__text">
            <strong>CatálogoZap</strong>
            <small>Catálogo Digital + WhatsApp</small>
          </span>
        </button>

        <nav class="main-nav" aria-label="Navegação principal">
          <button
            type="button"
            class="nav-pill"
            :class="{ 'nav-pill--active': view !== 'orders' }"
            @click="view = activeOrder ? 'tracker' : selectedProduct ? 'checkout' : 'catalog'"
          >
            Contratar serviço
          </button>
          <button
            type="button"
            class="nav-pill"
            :class="{ 'nav-pill--active': view === 'orders' }"
            @click="view = 'orders'"
          >
            Consultar pedidos
          </button>
        </nav>
      </div>
    </header>

    <main class="container main-content">
      <div v-if="view !== 'orders'" class="stepper" aria-label="Etapas da contratação">
        <span class="stepper__step" :class="{ 'stepper__step--active': view === 'catalog', 'stepper__step--done': view !== 'catalog' }">
          1. Plano
        </span>
        <span class="stepper__sep" aria-hidden="true">/</span>
        <span class="stepper__step" :class="{ 'stepper__step--active': view === 'checkout', 'stepper__step--done': view === 'tracker' }">
          2. Checkout
        </span>
        <span class="stepper__sep" aria-hidden="true">/</span>
        <span class="stepper__step" :class="{ 'stepper__step--active': view === 'tracker' }">
          3. Pagamento
        </span>
      </div>

      <ProductCatalog
        v-if="view === 'catalog'"
        :products="products"
        :selected-product-id="selectedProduct?.id ?? null"
        :loading="loadingProducts"
        :error="productsError"
        @select="handleSelectProduct"
        @retry="loadInitialData"
      />

      <CheckoutForm
        v-else-if="view === 'checkout' && selectedProduct"
        :product="selectedProduct"
        :submitting="submittingCheckout"
        :payment-mode="paymentMode"
        :server-error="checkoutError"
        :server-field-errors="checkoutFieldErrors"
        @back="view = 'catalog'"
        @submit="handleCheckoutSubmit"
      />

      <PaymentTracker
        v-else-if="view === 'tracker' && activeOrder"
        :order="activeOrder"
        :busy="trackerBusy"
        :action-error="trackerError"
        :feedback-message="trackerFeedback"
        @refresh="handleRefreshOrder"
        @cancel-order="handleCancelOrder"
        @retry-payment="handleRetryPayment"
        @simulate-outcome="handleSimulateOutcome"
        @start-new="handleStartNew"
      />

      <OrderLookup v-else-if="view === 'orders'" @open-order="handleOpenOrder" />
    </main>

    <footer class="site-footer">
      <div class="container site-footer__inner">
        <p>Desafio Técnico Full Stack Júnior • Vue 3 + Node.js/Express + SQLite</p>
        <a href="/api-docs" target="_blank" rel="noopener noreferrer">
          Documentação OpenAPI (Swagger) ↗
        </a>
      </div>
    </footer>
  </div>
</template>
