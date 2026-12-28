'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bless-auth-test-'));
process.env.DB_PATH=path.join(dir,'bless.sqlite');
process.env.UPLOAD_DIR=path.join(dir,'uploads');
const {server,db}=require('../server');
let base;
async function req(url,method='GET',data,cookie=''){
 const r=await fetch(base+url,{method,headers:{...(data?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})});
 const type=r.headers.get('content-type')||'';const json=type.includes('application/json')?await r.json():await r.text();return {status:r.status,json,cookie:r.headers.get('set-cookie')?.split(';')[0]||''};
}
test('Satu pintu login admin/pelanggan, pendaftaran, sandi, dan privasi transaksi',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 base=`http://127.0.0.1:${server.address().port}`;
 try{
  const plain={name:'Pembeli BLESS',email:'pelanggan@example.test',password:'PanjangSekali!27'};
  let r=await req('/api/customer/register','POST',plain);
  assert.equal(r.status,201);assert.equal(r.json.user.role,'customer');
  const customerCookie=r.cookie;assert.ok(customerCookie.startsWith('bless_auth='));
  assert.ok(db.prepare('SELECT password_hash FROM customer_passwords').get().password_hash!=='PanjangSekali!27');
  assert.equal((await req('/api/me','GET',null,customerCookie)).json.user.email,plain.email);
  assert.equal((await req('/api/customer/register','POST',plain)).status,409);
  assert.equal((await req('/api/customer/login','POST',{email:plain.email,password:'Wrong Password'})).status,401);
  assert.equal((await req('/api/my/orders')).status,401);
  // Older guest orders must not be exposed to an unverified newly-registered account.
  db.prepare(`INSERT INTO orders(code,buyer_name,email,phone,address,subtotal,shipping,total,payment_method) VALUES (?,?,?,?,?,?,?,?,?)`).run('ORD-OLD-PRIVACY','Guest Buyer',plain.email,'0812345678','Alamat',100,0,100,'transfer');
  let orders=await req('/api/my/orders','GET',null,customerCookie);
  assert.equal(orders.status,200);assert.equal(orders.json.orders.length,0);
  r=await req('/api/my/profile','GET',null,customerCookie);
  assert.equal(r.status,200);assert.equal(r.json.has_password,true);
  assert.equal((await req('/api/customer/password','POST',{old_password:plain.password,new_password:'KataSandiBaru!27'},customerCookie)).status,200);
  assert.equal((await req('/api/customer/login','POST',{email:plain.email,password:plain.password})).status,401);
  r=await req('/api/customer/login','POST',{email:plain.email,password:'KataSandiBaru!27'});
  assert.equal(r.status,200);assert.ok(r.cookie);
  r=await req('/api/auth/login','POST',{email:'admin@bless.example',password:'BlessAdmin2026!'});
  assert.equal(r.status,200);assert.equal(r.json.user.role,'admin');
  assert.equal((await req('/api/auth/login','POST',{email:plain.email,password:'KataSandiBaru!27'})).json.user.role,'customer');
  assert.equal((await req('/api/auth/login','POST',{email:'admin@bless.example',password:'invalid-password'})).status,401);
  assert.equal((await req('/api/admin/overview','GET',null,customerCookie)).status,401);
  assert.equal((await req('/api/admin/overview','GET',null,r.cookie)).status,200);
  assert.equal((await req('/login')).status,200);
  assert.equal((await req('/register')).status,200);
 }finally{
  await new Promise(resolve=>server.close(resolve));db.close();fs.rmSync(dir,{recursive:true,force:true});
 }
});
