import test from 'node:test'; import assert from 'node:assert';
process.env.DB_PATH=':memory:';
const {default:app}=await import('../src/app.js');
const server=app.listen(0); const base=`http://127.0.0.1:${server.address().port}`;
test('fluxo de compra',async()=>{
 const products=await (await fetch(base+'/products')).json(); assert.equal(products[0].price,700);
 const order=await (await fetch(base+'/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({customerName:'Cliente Teste',customerEmail:'cliente@teste.com',customerPhone:'85999999999',productId:1})})).json();
 assert.equal(order.status,'pending');
 const paid=await (await fetch(`${base}/orders/${order.id}/pay`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({outcome:'paid'})})).json();
 assert.equal(paid.status,'paid'); server.close();
});
