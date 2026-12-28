'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bless-complaint-test-'));
process.env.DB_PATH=path.join(dir,'complaint.sqlite');process.env.UPLOAD_DIR=path.join(dir,'uploads');
process.env.BLESS_HISTORY_SEED='0';
const {server,db}=require('../server');
let url,cookie='';
async function http(p,body,auth=false){const response=await fetch(url+p,{method:body===undefined?'GET':'POST',headers:{...(auth?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});const data=await response.json();return {status:response.status,data};}
function good(r,status=200){assert.equal(r.status,status,JSON.stringify(r.data));return r.data;}
test('Komplain: dibuat, balasan dua arah tercatat, diselesaikan sekali, tidak dapat dibalas ulang',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 url=`http://127.0.0.1:${server.address().port}`;
 try{
  const p=good(await http('/api/products')).products[0];
  const buyer={name:'Nadia QC',email:'nadia-complaint@example.test',phone:'081234567890',address:'Karawang Timur, Jawa Barat'};
  const order=good(await http('/api/orders',{...buyer,shipping_method:'pickup',items:[{id:p.id,qty:1}]}),201).order;
  const login=await fetch(url+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'admin@bless.example',password:'BlessAdmin2026!'})});
  assert.equal(login.status,200);cookie=login.headers.get('set-cookie').split(';')[0];
  const rows=good(await http('/api/admin/orders',undefined,true)).orders;
  const orderRow=rows.find(o=>o.code===order.code);
  good(await http('/api/admin/store/settings',{bank_name:'Bank Test',bank_number:'000123',bank_holder:'BLESS'},true));
  good(await http('/api/payments/submit',{code:order.code,email:buyer.email,amount:p.price,reference:'TRF-COMPLAINT-1'}),201);
  const pay=good(await http('/api/admin/payments',undefined,true)).payments.find(x=>x.code===order.code);
  assert.equal(pay.status,'approved','pembayaran simulasi sudah otomatis tercatat');
  good(await http('/api/admin/orders/status',{id:orderRow.id,status:'processing'},true));
  good(await http('/api/admin/orders/dispatch',{id:orderRow.id,courier:'Ambil Sendiri',tracking_number:''},true));
  good(await http('/api/admin/orders/status',{id:orderRow.id,status:'shipped'},true));
  const created=good(await http('/api/complaints',{code:order.code,email:buyer.email,kind:'Spesifikasi tidak sesuai',description:'Diameter berbeda dari ukuran yang diminta.'}),201).complaint;
  assert.equal(created.status,'open');
  assert.equal((await http('/api/complaints',{code:order.code,email:buyer.email,kind:'Produk rusak',description:'Duplikat komplain.'})).status,409);
  const adminList=()=>http('/api/admin/complaints',undefined,true);
  let detail=good(await adminList()).complaints.find(c=>c.id===created.id);
  assert.equal(detail.status,'open');assert.equal(detail.messages.length,0);
  assert.equal((await http('/api/admin/complaints/reply',{id:created.id,reply:'Tidak boleh diakses',status:'review'})).status,401);
  assert.equal((await http('/api/admin/complaints/reply',{id:created.id,reply:'Status salah',status:'random'},true)).status,400);
  good(await http('/api/admin/complaints/reply',{id:created.id,reply:'Mohon kirimkan hasil pengukuran kaliper.',status:'review'},true));
  detail=good(await adminList()).complaints.find(c=>c.id===created.id);
  assert.equal(detail.status,'review');assert.equal(detail.messages.length,1);assert.equal(detail.messages[0].sender,'admin');
  let tracked=good(await http('/api/track?'+new URLSearchParams({type:'order',code:order.code,email:buyer.email}))).result;
  assert.equal(tracked.complaints[0].messages[0].body,'Mohon kirimkan hasil pengukuran kaliper.');
  good(await http('/api/complaints/message',{code:order.code,email:buyer.email,complaint_id:created.id,message:'Hasil ukur 5,8 mm, seharusnya 6 mm.'}));
  assert.equal((await http('/api/complaints/message',{code:order.code,email:'someone@example.test',complaint_id:created.id,message:'Ini bukan pesanan saya.'})).status,404);
  good(await http('/api/admin/complaints/reply',{id:created.id,reply:'Kami memeriksa hasilnya dan akan mengirim pengganti.',status:'review'},true));
  good(await http('/api/admin/complaints/reply',{id:created.id,reply:'Barang pengganti sudah dikirim, kasus selesai.',status:'resolved'},true));
  detail=good(await adminList()).complaints.find(c=>c.id===created.id);
  assert.equal(detail.status,'resolved');assert.ok(detail.resolved_at);assert.equal(detail.messages.length,4);
  assert.deepEqual(detail.messages.map(m=>m.sender),['admin','customer','admin','admin']);
  assert.equal((await http('/api/admin/complaints/reply',{id:created.id,reply:'Tidak boleh ditanggapi lagi.',status:'review'},true)).status,409);
  assert.equal((await http('/api/admin/complaints/reply',{id:created.id,reply:'Tidak boleh diselesaikan dua kali.',status:'resolved'},true)).status,409);
  assert.equal((await http('/api/complaints/message',{code:order.code,email:buyer.email,complaint_id:created.id,message:'Tutup sudah.'})).status,409);
  tracked=good(await http('/api/track?'+new URLSearchParams({type:'order',code:order.code,email:buyer.email}))).result;
  assert.equal(tracked.complaints[0].status,'resolved');assert.equal(tracked.complaints[0].messages.length,4);
  assert.equal(good(await adminList()).complaints.find(c=>c.id===created.id).messages.length,4);
 }finally{await new Promise(resolve=>server.close(resolve));db.close();fs.rmSync(dir,{recursive:true,force:true});}
});
