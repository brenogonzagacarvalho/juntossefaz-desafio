<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api, ApiError } from '../services/api';
import type { Order, OrderStatus } from '../types/checkout';
import { ORDER_STATUS_META, formatCurrency, formatDateTime } from '../utils/format';

const emit = defineEmits<{
  openOrder: [order: Order];
}>();

const searchCode = ref('');
const statusFilter = ref<OrderStatus | ''>('');
const orders = ref<Order[]>([]);
const total = ref(0);
const loading = ref(false);
const searching = ref(false);
const error = ref('');

async function loadOrders() {
  loading.value = true;
  error.value = '';
  try {
    const data = await api.listOrders({
      status: statusFilter.value,
      limit: 20,
      offset: 0,
    });
    orders.value = data.items;
    total.value = data.pagination.total;
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Erro ao listar pedidos.';
  } finally {
    loading.value = false;
  }
}

async function handleLookup() {
  const code = searchCode.value.trim().toUpperCase();
  if (!code) {
    error.value = 'Informe o código do pedido (ex.: ORD-1A2B3C4D).';
    return;
  }
  searching.value = true;
  error.value = '';
  try {
    const order = await api.getOrder(code);
    emit('openOrder', order);
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Pedido não encontrado.';
  } finally {
    searching.value = false;
  }
}

async function selectFromList(orderId: string) {
  searching.value = true;
  error.value = '';
  try {
    const fullOrder = await api.getOrder(orderId);
    emit('openOrder', fullOrder);
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Erro ao abrir pedido.';
  } finally {
    searching.value = false;
  }
}

onMounted(loadOrders);
</script>

<template>
  <section class="section" aria-labelledby="lookup-heading">
    <div class="section__head">
      <span class="eyebrow">Consulta e histórico</span>
      <h2 id="lookup-heading" class="section__title">Acompanhe seus pedidos e transações</h2>
      <p class="section__subtitle">
        Busque diretamente pelo código do pedido ou filtre as transações recentes registradas no banco.
      </p>
    </div>

    <form class="card lookup-bar" @submit.prevent="handleLookup">
      <div class="lookup-bar__input-wrap">
        <label for="orderSearch" class="sr-only">Código do pedido</label>
        <input
          id="orderSearch"
          v-model="searchCode"
          type="text"
          class="field__input"
          placeholder="Digite o código do pedido (ex.: ORD-A1B2C3D4)"
          :disabled="searching"
        />
      </div>
      <button type="submit" class="btn btn--primary" :disabled="searching">
        {{ searching ? 'Buscando...' : 'Consultar pedido' }}
      </button>
    </form>

    <div v-if="error" class="alert alert--danger" role="alert">
      <p>{{ error }}</p>
    </div>

    <div class="card orders-card">
      <div class="orders-card__head">
        <div>
          <h3>Pedidos recentes</h3>
          <p class="orders-card__count">{{ total }} registro(s) encontrado(s)</p>
        </div>

        <div class="orders-card__filters">
          <label for="statusFilter" class="sr-only">Filtrar por status</label>
          <select
            id="statusFilter"
            v-model="statusFilter"
            class="field__input field__input--compact"
            @change="loadOrders"
          >
            <option value="">Todos os status</option>
            <option value="awaiting_payment">Aguardando pagamento</option>
            <option value="paid">Pagamento aprovado</option>
            <option value="failed">Pagamento recusado</option>
            <option value="canceled">Cancelado</option>
            <option value="pending">Pedido criado</option>
          </select>
          <button type="button" class="btn btn--secondary btn--sm" :disabled="loading" @click="loadOrders">
            Atualizar
          </button>
        </div>
      </div>

      <div v-if="loading" class="empty-state">Carregando pedidos...</div>

      <div v-else-if="orders.length === 0" class="empty-state">
        Nenhum pedido encontrado para o filtro selecionado.
      </div>

      <div v-else class="orders-table-wrap">
        <table class="orders-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Serviço</th>
              <th>Cliente</th>
              <th>Valor</th>
              <th>Status</th>
              <th>Criado em</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.id">
              <td class="mono-text">{{ order.id }}</td>
              <td>{{ order.productName }}</td>
              <td>
                <strong>{{ order.customerName }}</strong>
                <span class="table-sub">{{ order.customerEmail }}</span>
              </td>
              <td><strong>{{ formatCurrency(order.amount) }}</strong></td>
              <td>
                <span class="badge badge--sm" :class="`badge--${ORDER_STATUS_META[order.status].tone}`">
                  {{ ORDER_STATUS_META[order.status].label }}
                </span>
              </td>
              <td>{{ formatDateTime(order.createdAt) }}</td>
              <td>
                <button
                  type="button"
                  class="btn btn--secondary btn--sm"
                  :disabled="searching"
                  @click="selectFromList(order.id)"
                >
                  Detalhes
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
