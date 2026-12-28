'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const ROOT=path.join(__dirname,'..');

test('Database baru memiliki 12 bulan transaksi, satu akun pelanggan, RFQ, stok dan laporan konsisten',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bless-demo-year-'));
 const dbFile=path.join(temp,'db','shop.sqlite');
 try{
  const script=String.raw`
  const {db}=require('./server');
  const q=s=>db.prepare(s).get();
  const orders=q('SELECT COUNT(*) n FROM orders').n;
  const rfqs=q('SELECT COUNT(*) n FROM rfqs').n;
  const months=q('SELECT COUNT(DISTINCT substr(created_at,1,7)) n FROM orders').n;
  const customer=q('SELECT COUNT(*) n FROM customers').n;
  const owner=q("SELECT COUNT(*) n FROM orders WHERE customer_id=(SELECT id FROM customers WHERE email='pelanggan@majuteknik.example')").n;
  const pending=q("SELECT COUNT(*) n FROM payment_submissions WHERE status='submitted'").n;
  const suppliers=q('SELECT COUNT(*) n FROM supplier_pos').n;
  const paid=q("SELECT SUM(total) n FROM orders WHERE payment_status='paid'").n;
  const mismatch=q("SELECT COUNT(*) n FROM (SELECT p.id,p.stock,COALESCE(SUM(m.delta),0) d FROM products p LEFT JOIN stock_movements m ON m.product_id=p.id WHERE p.fulfillment='ready' GROUP BY p.id) WHERE stock<>d").n;
  const hash=db.prepare("SELECT password_hash FROM customer_passwords WHERE customer_id=(SELECT id FROM customers WHERE email='pelanggan@majuteknik.example')").get().password_hash;
  const files=db.prepare('SELECT stored_name FROM rfq_files').all().map(f=>f.stored_name);
  const result={orders,rfqs,months,customer,owner,pending,suppliers,paid,mismatch,hashed:hash!=='BlessPelanggan2026!'&&hash.includes(':'),files};
  console.log('BL_DATA_CHECK='+JSON.stringify(result));db.close();`;
  const env={...process.env,DB_PATH:dbFile,UPLOAD_DIR:path.join(temp,'uploads')};
  const output=execFileSync(process.execPath,['-e',script],{cwd:ROOT,env,encoding:'utf8',timeout:20000});
  const marker=output.split('\n').find(line=>line.startsWith('BL_DATA_CHECK='));
  const data=JSON.parse(marker.slice('BL_DATA_CHECK='.length));
  assert.ok(data.orders>=150);
  assert.equal(data.months,12);
  assert.ok(data.rfqs>=40);
  assert.equal(data.customer,1);
  assert.ok(data.owner>=15);
  assert.ok(data.paid>0&&data.pending>=1&&data.suppliers>=10);
  assert.equal(data.mismatch,0);
  assert.equal(data.hashed,true);
  assert.ok(data.files.length>=2);
  for(const name of data.files)assert.ok(fs.existsSync(path.join(temp,'uploads',name)));
  // Starting an existing database cannot insert the same history again.
  const rerun=execFileSync(process.execPath,['-e',script],{cwd:ROOT,env,encoding:'utf8',timeout:20000});
  const again=JSON.parse(rerun.split('\n').find(line=>line.startsWith('BL_DATA_CHECK=')).slice('BL_DATA_CHECK='.length));
  assert.equal(again.orders,data.orders);
  assert.equal(again.rfqs,data.rfqs);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
