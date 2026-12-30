<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Order, PaymentMethod } from '../types/checkout';
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  formatCurrency,
  formatDateTime,
  formatMethod,
  maskPhone,
} from '../utils/format';

const props = defineProps<{
  order: Order;
  busy: boolean;
  actionError: string;
  feedbackMessage: string;
}>();

const emit = defineEmits<{
  refresh: [];
  cancelOrder: [];
  retryPayment: [method: PaymentMethod];
  simulateOutcome: [payload: { paymentId: string; outcome: 'paid' | 'failed' | 'canceled' }];
  startNew: [];
}>();

const copied = ref(false);
const retryMethod = ref<PaymentMethod>('pix');

const latestPayment = computed(() => props.order.latestPayment || props.order.payments?.[0] || null);
const statusMeta = computed(() => ORDER_STATUS_META[props.order.status]);
const isSimulation = computed(() => latestPayment.value?.mode === 'simulation');

async function copyPixCode() {
  if (!latestPayment.value?.pixCode) return;
  try {
    await navigator.clipboard.writeText(latestPayment.value.pixCode);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2500);
  } catch {
    copied.value = false;
  }
}
</script>

<template>
  <section class="section" aria-labelledby="tracker-heading">
    <div class="section__head section__head--row">
      <div>
        <span class="eyebrow">Passo 3 de 3 • Pedido {{ order.id }}</span>
        <h2 id="tracker-heading" class="section__title">Acompanhamento do pagamento</h2>
      </div>
      <div class="tracker-head-actions">
        <button type="button" class="btn btn--secondary" :disabled="busy" @click="emit('refresh')">
          <span v-if="busy" class="spinner spinner--dark" aria-hidden="true"></span>
          Consultar status
        </button>
        <button type="button" class="btn btn--ghost" :disabled="busy" @click="emit('startNew')">
          Novo pedido
        </button>
      </div>
    </div>

    <div v-if="actionError" class="alert alert--danger" role="alert">
      <p>{{ actionError }}</p>
    </div>

    <div v-if="feedbackMessage" class="alert alert--info" role="status" aria-live="polite">
      <p>{{ feedbackMessage }}</p>
    </div>

    <div class="tracker-layout">
      <div class="card status-panel" :class="`status-panel--${statusMeta.tone}`" aria-live="polite">
        <div class="status-panel__header">
          <span class="badge" :class="`badge--${statusMeta.tone}`">
            {{ statusMeta.label }}
          </span>
          <span class="mono-tag">{{ order.id }}</span>
        </div>

        <h3 class="status-panel__title">
          <template v-if="order.status === 'awaiting_payment'">
            Cobrança iniciada — aguardando confirmação
          </template>
          <template v-else-if="order.status === 'paid'">
            Pagamento confirmado com sucesso!
          </template>
          <template v-else-if="order.status === 'failed'">
            Não foi possível aprovar o pagamento
          </template>
          <template v-else-if="order.status === 'canceled'">
            Pedido cancelado
          </template>
          <template v-else>
            Pedido criado e pronto para pagamento
          </template>
        </h3>
        <p class="status-panel__hint">{{ statusMeta.hint }}</p>

        <!-- ESTADO: PAGAMENTO INICIADO / AGUARDANDO PAGAMENTO -->
        <div v-if="order.status === 'awaiting_payment' && latestPayment" class="state-box">
          <div class="payment-meta-grid">
            <div>
              <span class="meta-label">Transação</span>
              <strong class="mono-text">{{ latestPayment.id }}</strong>
            </div>
            <div>
              <span class="meta-label">Referência externa</span>
              <strong class="mono-text">{{ latestPayment.externalId }}</strong>
            </div>
            <div>
              <span class="meta-label">Método</span>
              <strong>{{ formatMethod(latestPayment.method) }}</strong>
            </div>
            <div>
              <span class="meta-label">Expira em</span>
              <strong>{{ formatDateTime(latestPayment.expiresAt) }}</strong>
            </div>
          </div>

          <div v-if="latestPayment.pixCode" class="pix-box">
            <div class="pix-box__head">
              <strong>Código Pix Copia e Cola (simulado)</strong>
              <button type="button" class="btn btn--secondary btn--sm" @click="copyPixCode">
                {{ copied ? 'Código copiado!' : 'Copiar código' }}
              </button>
            </div>
            <code class="pix-box__code">{{ latestPayment.pixCode }}</code>
          </div>

          <div v-else class="card-pending-box">
            <strong>Autorização de cartão em processamento</strong>
            <p>
              Aguardando retorno assíncrono do gateway para confirmar ou recusar a transação.
            </p>
          </div>

          <div v-if="isSimulation" class="simulator-box">
            <div class="simulator-box__head">
              <span class="badge badge--warning">Simulador de Webhook (Ambiente de Testes)</span>
              <p>
                Dispara um evento assinado com <code>HMAC-SHA256</code> no backend
                (<code>POST /api/webhooks/payment</code>) para testar todos os estados do checkout:
              </p>
            </div>
            <div class="simulator-box__actions">
              <button
                type="button"
                class="btn btn--primary"
                :disabled="busy"
                @click="emit('simulateOutcome', { paymentId: latestPayment.id, outcome: 'paid' })"
              >
                Simular aprovação
              </button>
              <button
                type="button"
                class="btn btn--danger-outline"
                :disabled="busy"
                @click="emit('simulateOutcome', { paymentId: latestPayment.id, outcome: 'failed' })"
              >
                Simular recusa
              </button>
              <button
                type="button"
                class="btn btn--secondary"
                :disabled="busy"
                @click="emit('simulateOutcome', { paymentId: latestPayment.id, outcome: 'canceled' })"
              >
                Simular cancelamento
              </button>
            </div>
          </div>

          <div class="state-box__footer">
            <button type="button" class="btn btn--ghost" :disabled="busy" @click="emit('cancelOrder')">
              Cancelar pedido
            </button>
          </div>
        </div>

        <!-- ESTADO: APROVADO -->
        <div v-else-if="order.status === 'paid'" class="state-box state-box--success">
          <div class="receipt-grid">
            <div>
              <span class="meta-label">Serviço contratado</span>
              <strong>{{ order.productName }}</strong>
            </div>
            <div>
              <span class="meta-label">Valor pago</span>
              <strong>{{ formatCurrency(order.amount) }}</strong>
            </div>
            <div>
              <span class="meta-label">Pago em</span>
              <strong>{{ formatDateTime(latestPayment?.paidAt || order.updatedAt) }}</strong>
            </div>
            <div>
              <span class="meta-label">Método</span>
              <strong>{{ latestPayment ? formatMethod(latestPayment.method) : '—' }}</strong>
            </div>
          </div>
          <p class="next-steps">
            Guarde o código <strong>{{ order.id }}</strong>. Enviaremos o briefing do seu catálogo
            para <strong>{{ order.customerEmail }}</strong> e pelo WhatsApp
            <strong>{{ maskPhone(order.customerPhone) }}</strong>.
          </p>
        </div>

        <!-- ESTADO: RECUSADO / FALHA (PERMITE RETENTATIVA) -->
        <div v-else-if="order.status === 'failed'" class="state-box state-box--danger">
          <p class="failure-reason">
            <strong>Motivo retornado:</strong>
            {{ latestPayment?.failureReason || 'Pagamento não autorizado pela operadora.' }}
          </p>

          <div class="retry-box">
            <label for="retryMethod" class="field__label">Tentar novamente com:</label>
            <div class="retry-box__controls">
              <select id="retryMethod" v-model="retryMethod" class="field__input" :disabled="busy">
                <option value="pix">Pix (simulado)</option>
                <option value="credit_card">Cartão de crédito (simulado)</option>
              </select>
              <button
                type="button"
                class="btn btn--primary"
                :disabled="busy"
                @click="emit('retryPayment', retryMethod)"
              >
                Iniciar nova tentativa
              </button>
              <button
                type="button"
                class="btn btn--ghost"
                :disabled="busy"
                @click="emit('cancelOrder')"
              >
                Cancelar pedido
              </button>
            </div>
          </div>
        </div>

        <!-- ESTADO: CANCELADO -->
        <div v-else-if="order.status === 'canceled'" class="state-box">
          <p>
            O pedido <strong>{{ order.id }}</strong> foi encerrado. Por segurança, pedidos
            cancelados não aceitam novas cobranças.
          </p>
          <button type="button" class="btn btn--primary" @click="emit('startNew')">
            Escolher plano e fazer novo pedido
          </button>
        </div>
      </div>

      <aside class="card details-card">
        <h3>Detalhes do pedido</h3>
        <dl class="details-list">
          <div>
            <dt>Serviço</dt>
            <dd>{{ order.productName }}</dd>
          </div>
          <div>
            <dt>Valor</dt>
            <dd><strong>{{ formatCurrency(order.amount) }}</strong></dd>
          </div>
          <div>
            <dt>Cliente</dt>
            <dd>{{ order.customerName }}</dd>
          </div>
          <div v-if="order.businessName">
            <dt>Negócio</dt>
            <dd>{{ order.businessName }}</dd>
          </div>
          <div>
            <dt>E-mail</dt>
            <dd>{{ order.customerEmail }}</dd>
          </div>
          <div>
            <dt>WhatsApp</dt>
            <dd>{{ maskPhone(order.customerPhone) }}</dd>
          </div>
          <div>
            <dt>Criado em</dt>
            <dd>{{ formatDateTime(order.createdAt) }}</dd>
          </div>
        </dl>

        <div v-if="order.payments && order.payments.length > 0" class="attempts-section">
          <h4>Tentativas de pagamento ({{ order.payments.length }})</h4>
          <ul class="attempts-list">
            <li v-for="item in order.payments" :key="item.id" class="attempt-item">
              <div>
                <strong class="mono-text">{{ item.id }}</strong>
                <span>{{ formatMethod(item.method) }} • {{ formatDateTime(item.createdAt) }}</span>
              </div>
              <span class="badge badge--sm" :class="`badge--${PAYMENT_STATUS_META[item.status].tone}`">
                {{ PAYMENT_STATUS_META[item.status].label }}
              </span>
            </li>
          </ul>
        </div>
      </aside>
    </div>
  </section>
</template>
