<script setup lang="ts">
import type { Product } from '../types/checkout';
import { formatCurrency } from '../utils/format';

defineProps<{
  products: Product[];
  selectedProductId: number | null;
  loading: boolean;
  error: string;
}>();

const emit = defineEmits<{
  select: [product: Product];
  retry: [];
}>();
</script>

<template>
  <section class="section" aria-labelledby="catalog-heading">
    <div class="section__head">
      <span class="eyebrow">Passo 1 de 3</span>
      <h2 id="catalog-heading" class="section__title">
        Escolha o plano ideal para o seu negócio
      </h2>
      <p class="section__subtitle">
        Serviços digitais sob medida para transformar seu WhatsApp em um canal de vendas
        organizado, com preço fixo e sem mensalidade.
      </p>
    </div>

    <div v-if="loading" class="catalog-grid" aria-busy="true" aria-label="Carregando planos">
      <div v-for="n in 3" :key="n" class="card skeleton-card">
        <div class="skeleton skeleton--badge"></div>
        <div class="skeleton skeleton--title"></div>
        <div class="skeleton skeleton--text"></div>
        <div class="skeleton skeleton--price"></div>
        <div class="skeleton skeleton--line"></div>
        <div class="skeleton skeleton--line"></div>
        <div class="skeleton skeleton--btn"></div>
      </div>
    </div>

    <div v-else-if="error" class="alert alert--danger" role="alert">
      <div>
        <strong>Não foi possível carregar os serviços</strong>
        <p>{{ error }}</p>
      </div>
      <button type="button" class="btn btn--secondary" @click="emit('retry')">
        Tentar novamente
      </button>
    </div>

    <div v-else class="catalog-grid">
      <article
        v-for="product in products"
        :key="product.id"
        class="card product-card"
        :class="{
          'product-card--featured': product.featured,
          'product-card--selected': selectedProductId === product.id,
        }"
      >
        <div class="product-card__top">
          <span v-if="product.featured" class="badge badge--accent">Mais escolhido</span>
          <span v-else class="badge badge--neutral">Entrega em {{ product.deliveryDays }} dias</span>
          <span v-if="product.featured" class="product-card__delivery">
            {{ product.deliveryDays }} dias úteis
          </span>
        </div>

        <h3 class="product-card__title">{{ product.name }}</h3>
        <p class="product-card__tagline">{{ product.tagline }}</p>

        <div class="product-card__price-box">
          <span class="product-card__price">{{ formatCurrency(product.price) }}</span>
          <span class="product-card__billing">pagamento único</span>
        </div>

        <p class="product-card__description">{{ product.description }}</p>

        <ul class="feature-list">
          <li v-for="feature in product.features" :key="feature" class="feature-list__item">
            <span class="feature-list__check" aria-hidden="true">✓</span>
            <span>{{ feature }}</span>
          </li>
        </ul>

        <button
          type="button"
          class="btn product-card__cta"
          :class="product.featured || selectedProductId === product.id ? 'btn--primary' : 'btn--secondary'"
          @click="emit('select', product)"
        >
          {{ selectedProductId === product.id ? 'Plano selecionado' : 'Selecionar este plano' }}
        </button>
      </article>
    </div>
  </section>
</template>
