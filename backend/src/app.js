import express from 'express'; import cors from 'cors'; import db from './db.js';
const app=express(); app.use(cors()); app.use(express.json());
const product=p=>({...p,price:p.price_cents/100});
app.get('/health',(req,res)=>res.json({ok:true}));
app.get('/products',(req,res)=>res.json(db.prepare('SELECT * FROM products').all().map(product)));
app.post('/orders',(req,res)=>{
 const {customerName,customerEmail,customerPhone,productId}=req.body||{};
 if(!customerName?.trim()||!/^\S+@\S+\.\S+$/.test(customerEmail||'')||(customerPhone||'').replace(/\D/g,'').length<10) return res.status(400).json({error:'Preencha nome, e-mail válido e telefone com DDD.'});
 const p=db.prepare('SELECT * FROM products WHERE id=?').get(productId);
 if(!p) return res.status(404).json({error:'Produto não encontrado.'});
 const r=db.prepare('INSERT INTO orders(customer_name,customer_email,customer_phone,product_id,amount_cents,status) VALUES(?,?,?,?,?,?)').run(customerName.trim(),customerEmail.trim(),customerPhone.trim(),p.id,p.price_cents,'pending');
 res.status(201).json({id:Number(r.lastInsertRowid),status:'pending',amount:p.price_cents/100});
});
app.post('/orders/:id/pay',async(req,res)=>{
 const order=db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
 if(!order) return res.status(404).json({error:'Pedido não encontrado.'});
 if(order.status==='paid') return res.json({id:order.id,status:'paid'});
 // Simulação documentada: permite demonstrar sucesso, falha e cancelamento sem credenciais.
 // Para sandbox real, esta é a única função que deve chamar a API externa usando segredo do .env.
 const outcome=['paid','failed','canceled'].includes(req.body?.outcome)?req.body.outcome:'paid';
 db.prepare('UPDATE orders SET status=? WHERE id=?').run(outcome,order.id);
 res.json({id:order.id,status:outcome,mode:process.env.PAYMENT_MODE||'simulation'});
});
app.get('/orders/:id',(req,res)=>{
 const o=db.prepare('SELECT id,customer_name,customer_email,customer_phone,product_id,amount_cents,status,created_at FROM orders WHERE id=?').get(req.params.id);
 if(!o) return res.status(404).json({error:'Pedido não encontrado.'});
 res.json({...o,amount:o.amount_cents/100});
});
export default app;
