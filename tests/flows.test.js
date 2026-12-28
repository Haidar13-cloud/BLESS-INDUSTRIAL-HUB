'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bless-final-test-'));
process.env.DB_PATH=path.join(dir,'test.sqlite');process.env.UPLOAD_DIR=path.join(dir,'uploads');
const {server,db}=require('../server');
let origin,cookie='';
async function call(path,body=null,auth=false){const r=await fetch(origin+path,{method:body?'POST':'GET',headers:{...(auth?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});const text=await r.text();let data;try{data=JSON.parse(text)}catch{data=text};return {status:r.status,data,res:r};}
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.data));return r.data;};
const buyer={name:'Sari Teknik',email:'sari@example.test',phone:'081233556688',address:'Kawasan industri, Karawang, Jawa Barat'};
test('Transaksi katalog hingga pembayaran, pengiriman, refund, RFQ, supplier, laporan, dan keamanan',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));origin='http://127.0.0.1:'+server.address().port;
 try{
 const ps=ok(await call('/api/products')).products;assert.equal(ps.length,12);const p=ps[0];
 const image=await fetch(origin+p.image);assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/webp');
 assert.equal((await call('/api/admin/orders')).status,401);
 const created=ok(await call('/api/orders',{...buyer,shipping_method:'regular',buyer_po:'PO-TEST-1',items:[{id:p.id,qty:2}]}),201).order;
 assert.match(created.code,/ORD-\d{4}-[A-F0-9]{8}/);
 const status=()=>call('/api/track?'+new URLSearchParams({type:'order',code:created.code,email:buyer.email}));
 let x=ok(await status()).result;assert.equal(x.payment_status,'unpaid');assert.equal(x.shipping_quote_status,'ready');
 assert.equal((await call('/api/admin/login',{email:'admin@bless.example',password:'wrong'})).status,401);
 const auth=await call('/api/admin/login',{email:'admin@bless.example',password:'BlessAdmin2026!'});ok(auth);cookie=auth.res.headers.get('set-cookie').split(';')[0];
 const dashboard=ok(await call('/api/admin/overview',null,true));
 assert.equal(dashboard.monthly.length,12,'Grafik dashboard memiliki 12 bulan');
 assert.ok(dashboard.monthly.every(m=>/^\d{4}-\d{2}$/.test(m.month)&&m.revenue>=0&&m.orders>=0));
 assert.ok(Array.isArray(dashboard.latest_orders)&&dashboard.latest_orders.length<=6);
 assert.equal(typeof dashboard.paid.amount,'number');
 ok(await call('/api/admin/store/settings',{bank_name:'Bank Test',bank_number:'00000123456',bank_holder:'BLESS KAS',payment_instructions:'Transfer sesuai total invoice'},true));
 const row=ok(await call('/api/admin/orders',null,true)).orders.find(o=>o.code===created.code);
 assert.equal((await call('/api/admin/orders/status',{id:row.id,status:'confirmed'},true)).status,409);
 ok(await call('/api/admin/orders/shipping',{id:row.id,fee:20000,courier:'JNE',note:'Estimasi 2 hari'},true));
 x=ok(await status()).result;assert.equal(x.total,2*p.price+20000);assert.equal(x.shipping_quote_status,'ready');
 ok(await call('/api/payments/submit',{code:created.code,email:buyer.email,amount:x.total,reference:'TRANSFER-BANK-001'}),201);
 assert.equal(ok(await status()).result.payment_status,'paid');
 assert.equal(ok(await call('/api/products')).products[0].stock,p.stock-2);
 const payment=ok(await call('/api/admin/payments',null,true)).payments.find(z=>z.code===created.code);
 assert.equal(payment.status,'approved');
 assert.equal((await call('/api/admin/payments/verify',{id:payment.id,decision:'approve'},true)).status,409);
 assert.equal(ok(await status()).result.payment_status,'paid');
 assert.equal(ok(await call('/api/products')).products[0].stock,p.stock-2);
 ok(await call('/api/admin/orders/status',{id:row.id,status:'processing'},true));
 assert.equal((await call('/api/admin/orders/status',{id:row.id,status:'shipped'},true)).status,409);
 ok(await call('/api/admin/orders/dispatch',{id:row.id,courier:'JNE',tracking_number:'JP-2026-1111'},true));
 ok(await call('/api/admin/orders/status',{id:row.id,status:'shipped'},true));
 assert.equal(ok(await status()).result.tracking_number,'JP-2026-1111');
 ok(await call('/api/complaints',{code:created.code,email:buyer.email,kind:'Spesifikasi tidak sesuai',description:'Mohon pemeriksaan detail ukuran alat.'}),201);
 const complaint=ok(await call('/api/admin/complaints',null,true)).complaints[0];
 ok(await call('/api/admin/complaints/reply',{id:complaint.id,reply:'Tim QC akan menghubungi Anda.',status:'resolved'},true));
 ok(await call('/api/admin/orders/status',{id:row.id,status:'completed'},true));
 assert.equal((await call('/api/orders/cancel',{code:created.code,email:buyer.email,reason:'Batal'})).status,409);
 const invoice=await fetch(origin+'/api/invoice?'+new URLSearchParams({code:created.code,email:buyer.email}));assert.equal(invoice.status,200);assert((await invoice.text()).includes('TAGIHAN PESANAN'));
 // Unpaid cancellation must not change stock.
 const pending=ok(await call('/api/orders',{...buyer,shipping_method:'pickup',items:[{id:p.id,qty:1}]}),201).order;
 ok(await call('/api/orders/cancel',{code:pending.code,email:buyer.email,reason:'Salah jumlah'}));
 assert.equal(ok(await call('/api/products')).products[0].stock,p.stock-2);
 // Paid cancellation requests refund, only verified refund restores stock.
 const refundOrder=ok(await call('/api/orders',{...buyer,shipping_method:'pickup',items:[{id:p.id,qty:1}]}),201).order;
 ok(await call('/api/payments/submit',{code:refundOrder.code,email:buyer.email,amount:p.price,reference:'TRANSFER-2'}),201);
 const pay2=ok(await call('/api/admin/payments',null,true)).payments.find(z=>z.code===refundOrder.code);
 assert.equal(pay2.status,'approved');
 assert.equal(ok(await call('/api/products')).products[0].stock,p.stock-3);
 ok(await call('/api/orders/cancel',{code:refundOrder.code,email:buyer.email,reason:'Perubahan kebutuhan'}));
 const refund=ok(await call('/api/admin/payments',null,true)).refunds.find(z=>z.code===refundOrder.code);
 ok(await call('/api/admin/refunds/resolve',{id:refund.id,decision:'approve',note:'TRANSFER REFUND VERIFIED 2026'},true));
 assert.equal(ok(await call('/api/products')).products[0].stock,p.stock-2);
 assert.equal((await call('/api/admin/refunds/resolve',{id:refund.id,decision:'approve',note:'repeat'},true)).status,409);
 // Custom: files, revision, quote and verified design consent, generate sales order once.
 const upload=Buffer.from('%PDF-1.7\nSample drawing\n').toString('base64');
 const rfq=ok(await call('/api/rfqs',{...buyer,title:'Special form cutter',category:'Custom Machining',specifications:'Solid carbide Ø11.7 ±0.01 mm',quantity:10,budget_min:1000000,budget_max:3500000,files:[{name:'drawing-rev01.pdf',data:upload},{name:'drawing-rev01.step',data:Buffer.from('STEP CAD text').toString('base64')}]}),201).rfq;
 let rfqTrack=ok(await call('/api/track?'+new URLSearchParams({type:'rfq',code:rfq.code,email:buyer.email}))).result;
 assert.equal(rfqTrack.files.length,2);
 const rfqAdmin=ok(await call('/api/admin/rfqs',null,true)).rfqs.find(x=>x.code===rfq.code);
 assert.equal((await call('/api/admin/files/'+rfqTrack.files[0].id)).status,401);
 ok(await call('/api/rfqs/message',{code:rfq.code,email:buyer.email,message:'Mohon konfirmasi dimensi.'}));
 ok(await call('/api/admin/rfqs/message',{id:rfqAdmin.id,message:'Dimensi akan diperiksa.'},true));
 // Klarifikasi harus dibalas sebelum BLESS boleh menetapkan harga.
 assert.equal((await call('/api/admin/rfqs/quote',{id:rfqAdmin.id,amount:2150000,lead_days:21},true)).status,409);
 ok(await call('/api/rfqs/message',{code:rfq.code,email:buyer.email,message:'Diameter Ø11.7, toleransi sesuai drawing.'}));
 ok(await call('/api/admin/rfqs/quote',{id:rfqAdmin.id,amount:2150000,lead_days:21,notes:'Sesuai Rev01'},true));
 ok(await call('/api/rfqs/revision',{code:rfq.code,email:buyer.email,specifications:'Solid carbide Ø11.8 ±0.01 mm',note:'Ukuran diubah',files:[{name:'drawing-rev02.pdf',data:upload}]}));
 rfqTrack=ok(await call('/api/track?'+new URLSearchParams({type:'rfq',code:rfq.code,email:buyer.email}))).result;assert.equal(rfqTrack.design_revision,2);
 ok(await call('/api/admin/rfqs/quote',{id:rfqAdmin.id,amount:2350000,lead_days:16,notes:'Desain Rev02'},true));
 assert.equal((await call('/api/quotes/respond',{code:rfq.code,email:buyer.email,action:'accept'})).status,400);
 const approved=ok(await call('/api/quotes/respond',{code:rfq.code,email:buyer.email,action:'accept',design_confirmed:true,address:buyer.address})).result;
 assert.equal(approved.status,'accepted');assert.match(approved.order_code,/^SO-/);
 assert.equal((await call('/api/quotes/respond',{code:rfq.code,email:buyer.email,action:'accept',design_confirmed:true})).status,409);
 const so=ok(await call('/api/track?'+new URLSearchParams({type:'order',code:approved.order_code,email:buyer.email}))).result;
 assert.equal(so.items[0].qty,10);assert.equal(so.rfq_id,rfqAdmin.id);
 assert.equal(ok(await call('/api/admin/rfqs',null,true)).rfqs.find(x=>x.id===rfqAdmin.id).order.code,approved.order_code);
 // Supplier: receipt must update inventory and reject over-receipt.
 const po=ok(await call('/api/admin/suppliers/po',{supplier:'PT Supplier Tooling',item_name:'End Mill stock replenishment',product_id:p.id,quantity:5,unit_cost:80000},true),201).po;
 ok(await call('/api/admin/suppliers/receive',{id:po.id,quantity:3},true));
 assert.equal((await call('/api/admin/suppliers/receive',{id:po.id,quantity:5},true)).status,409);
 assert.equal(ok(await call('/api/products')).products[0].stock,p.stock+1);
 // Reports access restriction, exports and notifications.
 assert.equal((await call('/api/admin/reports')).status,401);
 const report=ok(await call('/api/admin/reports',null,true));assert(report.summary.paid_revenue>0);
 const exported=await fetch(origin+'/api/admin/reports/export?type=orders',{headers:{Cookie:cookie}});assert.equal(exported.status,200);assert((await exported.text()).includes('ORD-'));
 const notify=ok(await call('/api/admin/notifications',null,true));assert(notify.notifications.length>3);
 const inventory=ok(await call('/api/admin/inventory',null,true));assert(inventory.movements.length>3);
 assert.equal((await call('/auth/google')).status,404);
 }finally{await new Promise(resolve=>server.close(resolve));db.close();fs.rmSync(dir,{recursive:true,force:true});}
});
