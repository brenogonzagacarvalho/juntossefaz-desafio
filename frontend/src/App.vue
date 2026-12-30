<script setup lang="ts">
import {onMounted,ref} from 'vue';
type Product={id:number;name:string;description:string;price:number};
const product=ref<Product|null>(null),loading=ref(true),paying=ref(false),message=ref(''),error=ref('');
const form=ref({customerName:'',customerEmail:'',customerPhone:'',outcome:'paid'});
onMounted(async()=>{try{product.value=(await (await fetch('/api/products')).json())[0]}catch{error.value='Não foi possível carregar o serviço. Confira se o backend está rodando.'}finally{loading.value=false}});
async function checkout(){
 error.value='';message.value='';paying.value=true;
 try{
  const orderRes=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...form.value,productId:product.value?.id})});
  const order=await orderRes.json(); if(!orderRes.ok) throw new Error(order.error);
  const payRes=await fetch(`/api/orders/${order.id}/pay`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({outcome:form.value.outcome})});
  const payment=await payRes.json(); if(!payRes.ok) throw new Error(payment.error);
  const status=await (await fetch(`/api/orders/${order.id}`)).json();
  message.value=status.status==='paid'?`Pagamento aprovado! Pedido #${status.id} confirmado.`:
    status.status==='failed'?`Pagamento recusado no pedido #${status.id}. Você pode tentar novamente.`:
    `Pagamento cancelado no pedido #${status.id}.`;
 }catch(e){error.value=e instanceof Error?e.message:'Erro inesperado.'}finally{paying.value=false}
}
</script>
<template><main><section class="hero">
<p>JuntosSeFaz • Desafio Full Stack Júnior</p>
<h1 v-if="loading">Carregando serviço...</h1>
<template v-else-if="product"><h1>{{product.name}}</h1><p>{{product.description}}</p><p class="price">R$ {{product.price.toFixed(2).replace('.',',')}}</p>
<form @submit.prevent="checkout">
<label>Nome<input v-model="form.customerName" required minlength="3" autocomplete="name"></label>
<label>E-mail<input v-model="form.customerEmail" required type="email" autocomplete="email"></label>
<label>Telefone com DDD<input v-model="form.customerPhone" required minlength="10" autocomplete="tel" placeholder="85 99999-9999"></label>
<label>Resultado do pagamento simulado<select v-model="form.outcome"><option value="paid">Aprovado</option><option value="failed">Recusado</option><option value="canceled">Cancelado</option></select></label>
<button :disabled="paying">{{paying?'Processando pagamento...':'Finalizar compra'}}</button>
</form></template>
<p v-if="message" class="status">{{message}}</p><p v-if="error" class="status error">{{error}}</p>
</section></main></template>
