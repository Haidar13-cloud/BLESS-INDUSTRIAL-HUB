'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'bless-v63-deadline-'));
process.env.DB_PATH=path.join(folder,'checkout.sqlite');
process.env.UPLOAD_DIR=path.join(folder,'uploads');
const {server,db}=require('../server');
let base;
async function call(url,data,cookie=''){
 const response=await fetch(base+url,{method:data===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),...(data===undefined?{}:{'Content-Type':'application/json'})},body:data===undefined?undefined:JSON.stringify(data)});
 return {status:response.status,response,body:await response.json()};
}
test('checkout profil tersimpan dan pesanan melewati 24 jam dibatalkan oleh sistem',async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));base='http://127.0.0.1:'+server.address().port;
 try{
  const count=db.prepare("SELECT COUNT(*) count FROM orders WHERE status='cancelled' AND cancel_actor='system'").get().count;
  assert.ok(count>0,'riwayat contoh yang melampaui tenggat sudah dibatalkan pada startup');
  const r=await call('/api/customer/register',{name:'Pembeli Baru',email:'pembeli-v63@example.test',password:'PasswordV63!A'});
  assert.equal(r.status,201,JSON.stringify(r.body));
  const cookie=r.response.headers.get('set-cookie').split(';')[0];
  const prod=(await call('/api/products')).body.products[0];
  const data={name:'Pembeli Baru',email:'pembeli-v63@example.test',phone:'08123456789',address:'Jalan Pabrik 1 Bandung',items:[{id:prod.id,qty:1}],payment_method:'qris'};
  let o=await call('/api/orders',data,cookie);
  assert.equal(o.status,409,'pembeli baru harus mengisi alamat kontak dahulu');
  let profile=await call('/api/my/profile',{name:'Penerima Barang',phone:data.phone,company:'PT Testing',default_address:data.address},cookie);
  assert.equal(profile.status,200,JSON.stringify(profile.body));
  assert.equal(profile.body.profile.complete,true,'rekening pelanggan tidak wajib untuk belanja');
  const saved=(await call('/api/my/profile',undefined,cookie)).body.profile;
  assert.equal(saved.default_address,data.address);
  assert.equal(saved.name,'Penerima Barang');
  o=await call('/api/orders',{...data,name:'Penerima Barang'},cookie);
  assert.equal(o.status,201,JSON.stringify(o.body));
  const order=o.body.order;
  const raw=db.prepare('SELECT id FROM orders WHERE code=?').get(order.code);
  assert.ok(raw?.id);
  // Reproduce old bug: a newer payment deadline must not extend an old order.
  db.prepare("UPDATE orders SET created_at=datetime('now','-25 hours'),payment_deadline=datetime('now','+10 hours') WHERE id=?").run(raw.id);
  const track=await call('/api/track?'+new URLSearchParams({type:'order',code:order.code,email:data.email}));
  assert.equal(track.body.result.status,'cancelled');
  assert.equal(track.body.result.cancel_actor,'system');
  assert.match(track.body.result.cancel_reason,/24 jam/);
  const blocked=await call('/api/payments/submit',{code:order.code,email:data.email,amount:prod.price,reference:'SIM-INVALID'});
  assert.equal(blocked.status,409,'server harus menolak pembayaran setelah 24 jam');
  const fresh=await call('/api/orders',{...data,name:'Penerima Barang'},cookie);
  assert.equal(fresh.status,201);
  const payment=await call('/api/payments/submit',{code:fresh.body.order.code,email:data.email,amount:prod.price,reference:'SIM-VALID'});
  assert.equal(payment.status,201,JSON.stringify(payment.body));
  assert.equal(payment.body.order.payment_status,'paid');
  assert.equal(payment.body.order.status,'confirmed');
  const customerOrders=(await call('/api/my/orders',undefined,cookie)).body.orders;
  assert.ok(customerOrders.some(x=>x.code===order.code&&x.cancel_actor==='system'));
  assert.ok(customerOrders.some(x=>x.code===fresh.body.order.code&&x.payment_status==='paid'));
 }finally{
  await new Promise(resolve=>server.close(resolve));
  db.close();fs.rmSync(folder,{recursive:true,force:true});
 }
});
