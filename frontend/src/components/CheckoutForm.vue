<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import type { CreateOrderPayload, PaymentMethod, Product, ValidationIssue } from '../types/checkout';
import { formatCurrency, maskDocument, maskPhone, onlyDigits } from '../utils/format';

const props = defineProps<{
  product: Product;
  submitting: boolean;
  paymentMode: 'simulation' | 'sandbox';
  serverError: string;
  serverFieldErrors: ValidationIssue[];
}>();

const emit = defineEmits<{
  back: [];
  submit: [payload: { order: CreateOrderPayload; method: PaymentMethod }];
}>();

const form = reactive({
  customerName: '',
  customerEmail: '',
  customerPhone: '',
  customerDocument: '',
  businessName: '',
  method: 'pix' as PaymentMethod,
});

const fieldErrors = ref<Record<string, string>>({});

watch(
  () => props.serverFieldErrors,
  (issues) => {
    const next: Record<string, string> = {};
    for (const issue of issues) {
      if (!next[issue.field]) {
        next[issue.field] = issue.message;
      }
    }
    fieldErrors.value = next;
  }
);

function handlePhoneInput(event: Event) {
  const input = event.target as HTMLInputElement;
  form.customerPhone = maskPhone(input.value);
  delete fieldErrors.value.customerPhone;
}

function handleDocumentInput(event: Event) {
  const input = event.target as HTMLInputElement;
  form.customerDocument = maskDocument(input.value);
  delete fieldErrors.value.customerDocument;
}

function clearFieldError(field: string) {
  delete fieldErrors.value[field];
}

function fillDemoCustomer() {
  form.customerName = 'Mariana Alves';
  form.customerEmail = 'mariana@doceriacentral.com.br';
  form.customerPhone = '(85) 99876-5432';
  form.customerDocument = '529.982.247-25';
  form.businessName = 'Doceria Central';
  fieldErrors.value = {};
}

function validateLocally(): boolean {
  const errors: Record<string, string> = {};

  if (form.customerName.trim().length < 3) {
    errors.customerName = 'Informe seu nome completo (mínimo de 3 caracteres).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail.trim())) {
    errors.customerEmail = 'Informe um endereço de e-mail válido.';
  }
  const phoneDigits = onlyDigits(form.customerPhone);
  if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
    errors.customerPhone = 'Informe um WhatsApp/telefone válido com DDD (10 ou 11 dígitos).';
  }
  const docDigits = onlyDigits(form.customerDocument);
  if (docDigits.length !== 11 && docDigits.length !== 14) {
    errors.customerDocument = 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.';
  }

  fieldErrors.value = errors;
  return Object.keys(errors).length === 0;
}

function handleSubmit() {
  if (!validateLocally()) return;

  emit('submit', {
    order: {
      productId: props.product.id,
      customerName: form.customerName.trim(),
      customerEmail: form.customerEmail.trim(),
      customerPhone: onlyDigits(form.customerPhone),
      customerDocument: onlyDigits(form.customerDocument),
      businessName: form.businessName.trim() || undefined,
    },
    method: form.method,
  });
}
</script>

<template>
  <section class="section" aria-labelledby="checkout-heading">
    <div class="section__head section__head--row">
      <div>
        <span class="eyebrow">Passo 2 de 3</span>
        <h2 id="checkout-heading" class="section__title">Finalize sua contratação</h2>
        <p class="section__subtitle">
          Preencha seus dados para gerar o pedido e iniciar o pagamento com segurança.
        </p>
      </div>
      <button type="button" class="btn btn--ghost" :disabled="submitting" @click="emit('back')">
        ← Trocar plano
      </button>
    </div>

    <div class="checkout-layout">
      <form class="card checkout-form" novalidate @submit.prevent="handleSubmit">
        <div class="checkout-form__header">
          <h3>Seus dados</h3>
          <button
            v-if="paymentMode === 'simulation'"
            type="button"
            class="btn btn--link"
            :disabled="submitting"
            @click="fillDemoCustomer"
          >
            Preencher dados de teste
          </button>
        </div>

        <div v-if="serverError" class="alert alert--danger" role="alert">
          <p>{{ serverError }}</p>
        </div>

        <div class="form-grid">
          <div class="field field--full">
            <label for="customerName" class="field__label">Nome completo *</label>
            <input
              id="customerName"
              v-model="form.customerName"
              type="text"
              autocomplete="name"
              placeholder="Ex.: Mariana Alves"
              class="field__input"
              :class="{ 'field__input--error': fieldErrors.customerName }"
              :aria-invalid="Boolean(fieldErrors.customerName)"
              :disabled="submitting"
              @input="clearFieldError('customerName')"
            />
            <span v-if="fieldErrors.customerName" class="field__error">
              {{ fieldErrors.customerName }}
            </span>
          </div>

          <div class="field">
            <label for="customerEmail" class="field__label">E-mail *</label>
            <input
              id="customerEmail"
              v-model="form.customerEmail"
              type="email"
              autocomplete="email"
              placeholder="voce@suaempresa.com.br"
              class="field__input"
              :class="{ 'field__input--error': fieldErrors.customerEmail }"
              :aria-invalid="Boolean(fieldErrors.customerEmail)"
              :disabled="submitting"
              @input="clearFieldError('customerEmail')"
            />
            <span v-if="fieldErrors.customerEmail" class="field__error">
              {{ fieldErrors.customerEmail }}
            </span>
          </div>

          <div class="field">
            <label for="customerPhone" class="field__label">WhatsApp com DDD *</label>
            <input
              id="customerPhone"
              :value="form.customerPhone"
              type="tel"
              inputmode="numeric"
              autocomplete="tel"
              placeholder="(85) 99999-9999"
              class="field__input"
              :class="{ 'field__input--error': fieldErrors.customerPhone }"
              :aria-invalid="Boolean(fieldErrors.customerPhone)"
              :disabled="submitting"
              @input="handlePhoneInput"
            />
            <span v-if="fieldErrors.customerPhone" class="field__error">
              {{ fieldErrors.customerPhone }}
            </span>
          </div>

          <div class="field">
            <label for="customerDocument" class="field__label">CPF ou CNPJ *</label>
            <input
              id="customerDocument"
              :value="form.customerDocument"
              type="text"
              inputmode="numeric"
              placeholder="000.000.000-00"
              class="field__input"
              :class="{ 'field__input--error': fieldErrors.customerDocument }"
              :aria-invalid="Boolean(fieldErrors.customerDocument)"
              :disabled="submitting"
              @input="handleDocumentInput"
            />
            <span v-if="fieldErrors.customerDocument" class="field__error">
              {{ fieldErrors.customerDocument }}
            </span>
          </div>

          <div class="field">
            <label for="businessName" class="field__label">Nome do negócio (opcional)</label>
            <input
              id="businessName"
              v-model="form.businessName"
              type="text"
              placeholder="Ex.: Doceria Central"
              class="field__input"
              :disabled="submitting"
            />
          </div>
        </div>

        <fieldset class="method-fieldset" :disabled="submitting">
          <legend class="field__label">Forma de pagamento</legend>
          <div class="method-grid">
            <label
              class="method-option"
              :class="{ 'method-option--active': form.method === 'pix' }"
            >
              <input v-model="form.method" type="radio" value="pix" name="paymentMethod" />
              <div>
                <strong>Pix</strong>
                <span>Gera código copia e cola com confirmação instantânea</span>
              </div>
            </label>

            <label
              class="method-option"
              :class="{ 'method-option--active': form.method === 'credit_card' }"
            >
              <input v-model="form.method" type="radio" value="credit_card" name="paymentMethod" />
              <div>
                <strong>Cartão de crédito</strong>
                <span>Autorização simulada em ambiente de testes</span>
              </div>
            </label>
          </div>
        </fieldset>

        <button type="submit" class="btn btn--primary btn--lg btn--full" :disabled="submitting">
          <span v-if="submitting" class="spinner" aria-hidden="true"></span>
          {{ submitting ? 'Iniciando pagamento...' : `Iniciar pagamento • ${formatCurrency(product.price)}` }}
        </button>

        <p class="checkout-form__security-note">
          O valor final é sempre validado no backend a partir do plano selecionado.
        </p>
      </form>

      <aside class="card summary-card" aria-label="Resumo do pedido">
        <span class="badge badge--neutral">Resumo da contratação</span>
        <h3 class="summary-card__title">{{ product.name }}</h3>
        <p class="summary-card__description">{{ product.description }}</p>

        <ul class="feature-list feature-list--compact">
          <li v-for="feature in product.features" :key="feature" class="feature-list__item">
            <span class="feature-list__check" aria-hidden="true">✓</span>
            <span>{{ feature }}</span>
          </li>
        </ul>

        <div class="summary-card__totals">
          <div class="summary-card__row">
            <span>Prazo estimado</span>
            <strong>{{ product.deliveryDays }} dias úteis</strong>
          </div>
          <div class="summary-card__row summary-card__row--total">
            <span>Total a pagar</span>
            <strong>{{ formatCurrency(product.price) }}</strong>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>
