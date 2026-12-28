'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bless-rfq-flow-'));
process.env.DB_PATH=path.join(dir,'flow.sqlite');process.env.UPLOAD_DIR=path.join(dir,'uploads');process.env.BLESS_HISTORY_SEED='0';
const {server,db}=require('../server');let base='',cookie='';
const buyer={name:'Procurement Demo',email:'rfq-procurement@example.test',phone:'08123456781',title:'Special End Mill',category:'Cutting Tools',quantity:10,specifications:'Solid carbide Ø11,7 mm dengan toleransi 0,02 mm'};
async function call(url,body,asAdmin=false){const res=await fetch(base+url,{method:body===undefined?'GET':'POST',headers:{...(asAdmin?{Cookie:cookie}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});return {status:res.status,data:await res.json(),res};}
function ok(r,code=200){assert.equal(r.status,code,JSON.stringify(r.data));return r.data;}
const identify=(code)=>'/api/track?'+new URLSearchParams({type:'rfq',code,email:buyer.email});
test('RFQ: tiap pihak hanya bertindak pada gilirannya, penawaran terkunci, dan RFQ selesai jadi Sales Order satu kali',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port;
 try{
  const login=ok(await call('/api/auth/login',{email:'admin@bless.example',password:'BlessAdmin2026!'}));assert.equal(login.user.role,'admin');
  // Cookie is supplied by res; admin authentication uses the same unified login.
  const response=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'admin@bless.example',password:'BlessAdmin2026!'})});
  cookie=response.headers.get('set-cookie').split(';')[0];
  const created=ok(await call('/api/rfqs',buyer),201).rfq;
  const {code}=created;
  const adminRow=()=>call('/api/admin/rfqs',undefined,true).then(x=>ok(x).rfqs.find(r=>r.code===code));
  const clientRow=()=>call(identify(code)).then(x=>ok(x).result);
  let row=await adminRow();assert.equal(row.awaiting_party,'admin');assert.equal(row.status,'new');
  ok(await call('/api/admin/rfqs/message',{id:row.id,message:'Berapa toleransi diameter final?'},true));
  row=await adminRow();assert.equal(row.status,'review');assert.equal(row.awaiting_party,'customer');
  assert.equal((await call('/api/admin/rfqs/message',{id:row.id,message:'Pesan lagi'},true)).status,409);
  assert.equal((await call('/api/admin/rfqs/quote',{id:row.id,amount:1450000,lead_days:14},true)).status,409);
  ok(await call('/api/rfqs/message',{code,email:buyer.email,message:'Toleransi diameter 0,02 mm sesuai gambar.'}));
  row=await adminRow();assert.equal(row.awaiting_party,'admin');
  ok(await call('/api/admin/rfqs/quote',{id:row.id,amount:1450000,lead_days:14,notes:'Berdasarkan Rev1'},true));
  row=await adminRow();assert.equal(row.status,'quoted');assert.equal(row.awaiting_party,'customer');assert.equal(row.quote_history.length,1);
  assert.equal((await call('/api/admin/rfqs/quote',{id:row.id,amount:900000,lead_days:10},true)).status,409);
  assert.equal((await call('/api/admin/rfqs/message',{id:row.id,message:'Harga diubah'},true)).status,409);
  let client=await clientRow();assert.equal(client.awaiting_party,'customer');
  ok(await call('/api/quotes/respond',{code,email:buyer.email,action:'revision',note:'Mohon diameter 12 mm dan harga revisi.'}));
  row=await adminRow();assert.equal(row.status,'revision');assert.equal(row.awaiting_party,'admin');
  assert.equal(row.quote_history[0].status,'revision');
  ok(await call('/api/admin/rfqs/quote',{id:row.id,amount:1650000,lead_days:18,notes:'Revisi 02 disepakati'},true));
  row=await adminRow();assert.equal(row.quote_history.length,2);assert.equal(row.quote.version,2);
  assert.equal((await call('/api/quotes/respond',{code,email:buyer.email,action:'accept'})).status,400);
  const accepted=ok(await call('/api/quotes/respond',{code,email:buyer.email,action:'accept',design_confirmed:true,address:'Karawang Industri'})).result;
  assert.match(accepted.order_code,/^SO-/);
  row=await adminRow();assert.equal(row.status,'accepted');assert.equal(row.awaiting_party,'none');assert.equal(row.order.code,accepted.order_code);
  client=await clientRow();assert.equal(client.order.code,accepted.order_code);assert.equal(client.quote_history[0].status,'accepted');
  assert.equal((await call('/api/admin/rfqs/quote',{id:row.id,amount:2000000,lead_days:14},true)).status,409);
  assert.equal((await call('/api/quotes/respond',{code,email:buyer.email,action:'accept',design_confirmed:true,address:'Karawang Industri'})).status,409);
  assert.equal((await call('/api/rfqs/message',{code,email:buyer.email,message:'Setelah selesai'})).status,409);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM orders WHERE rfq_id=?').get(row.id).n,1);
  // A separate RFQ can be rejected definitively.
  const rejected=ok(await call('/api/rfqs',{...buyer,title:'RFQ kedua'}),201).rfq;
  const rejectedRow=ok(await call('/api/admin/rfqs',undefined,true)).rfqs.find(x=>x.code===rejected.code);
  ok(await call('/api/admin/rfqs/quote',{id:rejectedRow.id,amount:700000,lead_days:7},true));
  ok(await call('/api/quotes/respond',{code:rejected.code,email:buyer.email,action:'reject'}));
  assert.equal((await call('/api/admin/rfqs/quote',{id:rejectedRow.id,amount:300000,lead_days:4},true)).status,409);
  assert.equal(ok(await call(identify(rejected.code))).result.status,'rejected');
  // Expired quotes cannot be accepted and only admin can renew them.
  const expired=ok(await call('/api/rfqs',{...buyer,title:'RFQ ketiga'}),201).rfq;
  const expiredRow=ok(await call('/api/admin/rfqs',undefined,true)).rfqs.find(x=>x.code===expired.code);
  ok(await call('/api/admin/rfqs/quote',{id:expiredRow.id,amount:800000,lead_days:9},true));
  db.prepare("UPDATE rfq_quotes SET expires_at='2020-01-01T00:00:00.000Z' WHERE rfq_id=?").run(expiredRow.id);
  assert.equal((await call('/api/quotes/respond',{code:expired.code,email:buyer.email,action:'accept',design_confirmed:true,address:'Karawang'})).status,409);
  row=ok(await call('/api/admin/rfqs',undefined,true)).rfqs.find(x=>x.code===expired.code);
  assert.equal(row.awaiting_party,'admin');
  ok(await call('/api/admin/rfqs/quote',{id:expiredRow.id,amount:830000,lead_days:12},true));
  row=ok(await call('/api/admin/rfqs',undefined,true)).rfqs.find(x=>x.code===expired.code);
  assert.equal(row.awaiting_party,'customer');assert.equal(row.quote.version,2);assert.equal(row.quote_history[1].status,'superseded');
 }finally{await new Promise(resolve=>server.close(resolve));db.close();fs.rmSync(dir,{recursive:true,force:true})}
});
