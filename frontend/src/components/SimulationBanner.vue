<script setup lang="ts">
defineProps<{
  paymentMode: 'simulation' | 'sandbox';
}>();
</script>

<template>
  <div v-if="paymentMode === 'simulation'" class="sim-banner" role="note">
    <div class="container sim-banner__inner">
      <span class="sim-banner__dot" aria-hidden="true"></span>
      <p>
        <strong>Modo de simulação identificado:</strong>
        nenhum valor real é cobrado. O checkout reproduz o ciclo de um gateway real
        (cobrança pendente + confirmação via webhook assinado no backend).
      </p>
    </div>
  </div>
</template>
