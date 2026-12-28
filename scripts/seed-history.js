'use strict';
/**
 * Local-only, fictional 12-month commerce history for the BLESS project.
 * Inserted automatically only when a *new* database is first created.
 * No invented records are synchronized, emailed, or uploaded anywhere.
 * Re-running on a populated database is intentionally blocked.
 */
const fs=require('node:fs');
const path=require('node:path');

module.exports=function seedHistory(db,{passwordHash,uploadsDir}){
 const get=(sql,...params)=>db.prepare(sql).get(...params);
 const all=(sql,...params)=>db.prepare(sql).all(...params);
 const exec=(sql,...params)=>db.prepare(sql).run(...params);
 if(get("SELECT value FROM store_settings WHERE key='local_history_seed_v1'"))return {skipped:'already_seeded'};
 if(get('SELECT COUNT(*) AS n FROM orders').n||get('SELECT COUNT(*) AS n FROM rfqs').n){
  return {skipped:'existing_transactions'};
 }
 const day=(d)=>d.toISOString().slice(0,10);
 const stamp=(d)=>d.toISOString().slice(0,19).replace('T',' ');
 const fromDate=(date,n)=>new Date(date.getTime()+n*86400000);
 const utc=(y,m,d,h=10)=>new Date(Date.UTC(y,m,d,h,0,0));
 const now=new Date();
 const monthStart=utc(now.getUTCFullYear(),now.getUTCMonth()-11,1);
 const oneYearStart=utc(monthStart.getUTCFullYear(),monthStart.getUTCMonth(),1);
 const products=all('SELECT * FROM products ORDER BY id');
 const customers=[
  ['Nadia Prameswari','pelanggan@majuteknik.example','PT Maju Teknik Presisi','081200110011','Kawasan Industri Jababeka, Cikarang, Bekasi, Jawa Barat'],
  ['Rizky Adiwijaya','purchasing@sinar-presisi.example','PT Sinar Presisi','081200110012','Cibitung, Bekasi, Jawa Barat'],
  ['Dewi Putri','procurement@bintang-cnc.example','PT Bintang CNC','081200110013','Karawang Timur, Karawang, Jawa Barat'],
  ['Fajar Santoso','sales@prima-tooling.example','CV Prima Tooling','081200110014','Tangerang, Banten'],
  ['Anisa Rahma','order@teknik-mandiri.example','PT Teknik Mandiri','081200110015','Cikarang Selatan, Bekasi, Jawa Barat'],
  ['Bagas Nugroho','purchasing@surya-machining.example','PT Surya Machining','081200110016','Cilegon, Banten'],
  ['Ayu Lestari','procurement@mekanika-jaya.example','PT Mekanika Jaya','081200110017','Bandung, Jawa Barat'],
  ['Rendi Kurnia','admin@perkasa-engineering.example','CV Perkasa Engineering','081200110018','Cimahi, Jawa Barat'],
  ['Indah Permata','purchasing@andalas-industri.example','PT Andalas Industri','081200110019','Bogor, Jawa Barat'],
  ['Arif Firmansyah','pembelian@delta-pabrikasi.example','PT Delta Pabrikasi','081200110020','Cikampek, Karawang, Jawa Barat'],
 ];
 const initialStock=new Map();const soldReady=new Map();const stockEvents=[];
 const demoDxf=`0\nSECTION\n2\nHEADER\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nCIRCLE\n8\n0\n10\n0.0\n20\n0.0\n30\n0.0\n40\n6.0\n0\nLINE\n8\n0\n10\n-25.0\n20\n0.0\n11\n25.0\n21\n0.0\n0\nENDSEC\n0\nEOF\n`;
 db.exec('BEGIN IMMEDIATE');
 try{
  const first=customers[0];
  const account=exec('INSERT INTO customers(google_sub,email,name,avatar,created_at) VALUES(?,?,?,?,?)',
   'local:seeded-bless-customer',first[1],first[0],'',stamp(fromDate(oneYearStart,-4)));
  const customerId=Number(account.lastInsertRowid);
  exec('INSERT INTO customer_passwords(customer_id,password_hash) VALUES(?,?)',customerId,passwordHash('BlessPelanggan2026!'));
  exec('INSERT INTO customer_preferences(customer_id,company,phone,default_address) VALUES(?,?,?,?)',customerId,first[2],first[3],first[4]);
  const insertOrder=db.prepare(`INSERT INTO orders(code,customer_id,buyer_name,email,phone,company,address,notes,subtotal,shipping,total,status,payment_method,payment_status,shipping_method,shipping_status,shipping_courier,tracking_number,shipping_quote_status,paid_at,payment_deadline,stock_allocated,rfq_id,buyer_po,created_at,updated_at)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insertItem=db.prepare('INSERT INTO order_items(order_id,product_id,sku,product_name,qty,unit_price,line_total) VALUES (?,?,?,?,?,?,?)');
  const insertProof=db.prepare('INSERT INTO payment_submissions(order_id,amount,reference,status,note,submitted_at,reviewed_at,reviewed_by) VALUES (?,?,?,?,?,?,?,?)');
  const insertShip=db.prepare('INSERT INTO shipments(order_id,method,courier,tracking_number,shipping_cost,note,shipped_at,delivered_at,created_at) VALUES(?,?,?,?,?,?,?,?,?)');
  const insertRf=db.prepare(`INSERT INTO rfqs(code,customer_id,name,email,phone,company,title,category,specifications,quantity,budget_min,budget_max,needed_by,notes,status,design_revision,service_type,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insertQuote=db.prepare('INSERT INTO rfq_quotes(rfq_id,version,amount,lead_days,notes,status,design_revision,spec_snapshot,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)');
  const insertNotice=db.prepare('INSERT INTO notifications(email,subject,body,event,ref_code,delivery_status,created_at) VALUES (?,?,?,?,?,?,?)');
  const insertAudit=db.prepare('INSERT INTO audit_logs(actor,action,target,details,created_at) VALUES(?,?,?,?,?)');
  const adminId=get('SELECT id FROM admins ORDER BY id LIMIT 1').id;
  const cutoffs={pending:0,submitted:0,confirmed:0,processing:0,shipped:0,completed:0,cancelled:0,refunded:0};
  let numOrders=0;
  const shipmentMethods=['regular','regular','regular','regular','cargo','pickup'];
  const carriers=['JNE','J&T Express','Pos Indonesia','JNE','Pengiriman Cargo','Ambil sendiri'];
  function statusFor(created,i){
   const age=Math.floor((now.getTime()-created.getTime())/86400000);
   if(age>32){if(i%31===0)return 'cancelled';if(i%59===0)return 'refunded';return 'completed';}
   if(age<2)return i%2===0?'pending':'submitted';
   if(age<5)return i%3===0?'pending':'submitted';
   if(age<9)return i%2===0?'confirmed':'processing';
   if(age<15)return i%3===0?'processing':'shipped';
   if(age<23)return i%4===0?'shipped':'completed';
   return 'completed';
  }
  function addOrder({recordIndex,created,client,lines,status,rfqId=null,custom=false}){
   const age=Math.floor((now-created)/86400000);
   const code='ORD-'+String(created.getUTCFullYear())+'-'+String(recordIndex).padStart(5,'0');
   const method=shipmentMethods[recordIndex%shipmentMethods.length];
   const courier=carriers[recordIndex%carriers.length];
   const isPending=['pending','submitted'].includes(status);
   const paid=!['pending','submitted','cancelled'].includes(status);
   const refunded=status==='refunded';
   const paidAt=paid||refunded?stamp(fromDate(created,1)):null;
   const quoted=status!=='pending'||recordIndex%2===0;
   const shipCost=quoted?(method==='pickup'?0:method==='cargo'?87000+(recordIndex%3)*14000:23000+(recordIndex%5)*5500):0;
   const shippingQuoteStatus=quoted?'ready':'pending';
   const subtotal=lines.reduce((s,l)=>s+l.qty*l.price,0);
   const total=subtotal+shipCost;
   const postStatus=(status==='submitted'||status==='pending')?'pending':refunded?'cancelled':status;
   const payment=refunded?'refunded':status==='cancelled'?'unpaid':status==='submitted'?'submitted':status==='pending'?'unpaid':'paid';
   const tracking=['completed','shipped'].includes(status)&&method!=='pickup'?`BL${created.getUTCFullYear()}${String(recordIndex).padStart(9,'0')}`:'';
   const shippingStatus=status==='completed'?'delivered':status==='shipped'?'shipped':'pending';
   const endAt=status==='completed'?stamp(fromDate(created,8)):status==='cancelled'?stamp(fromDate(created,1)):stamp(created);
   const account=client===0?customerId:null;
   const deadline=payment==='unpaid'&&status==='pending'?stamp(fromDate(created,1)):null;
   const buyerPo=client>0&&recordIndex%3===0?`PR-${created.getUTCFullYear()}-${String(recordIndex).padStart(4,'0')}`:'';
   const order=insertOrder.run(code,account,customers[client][0],customers[client][1],customers[client][3],customers[client][2],customers[client][4],custom?'Sesuai spesifikasi RFQ yang disetujui.':'Pengiriman pada jam operasional gudang.',subtotal,shipCost,total,postStatus,'transfer',payment,method,shippingStatus,courier,tracking,shippingQuoteStatus,paidAt,deadline,paid&&!refunded?1:0,rfqId,buyerPo,stamp(created),endAt);
   const id=Number(order.lastInsertRowid);
   for(const l of lines){
    insertItem.run(id,l.productId||null,l.sku,l.name,l.qty,l.price,l.qty*l.price);
    if(l.productId){const p=products.find(p=>p.id===l.productId);if(p.fulfillment==='ready'&&(paid||refunded)){
     soldReady.set(p.id,(soldReady.get(p.id)||0)+(refunded?0:l.qty));
     stockEvents.push({productId:p.id,orderId:id,delta:-l.qty,action:'payment_confirmed',notes:`Alokasi barang ${code}`,at:paidAt});
     if(refunded)stockEvents.push({productId:p.id,orderId:id,delta:l.qty,action:'refund_restock',notes:`Pembatalan dan stok kembali ${code}`,at:stamp(fromDate(created,5))});
    }}
   }
   if(status==='submitted')insertProof.run(id,total,`TRF-${recordIndex}-BL`,'submitted','Menunggu pencocokan mutasi bank',stamp(fromDate(created,1)),null,null);
   else if(paid||refunded)insertProof.run(id,total,`TRF-${created.getUTCFullYear()}-${recordIndex}`,'approved','Nominal cocok dengan pembayaran yang diterima.',stamp(fromDate(created,1)),stamp(fromDate(created,1)),adminId);
   if(['completed','shipped','processing','confirmed'].includes(status)){
    const shipAt=['completed','shipped'].includes(status)?stamp(fromDate(created,5)):null;
    const recvAt=status==='completed'?stamp(fromDate(created,8)):null;
    insertShip.run(id,method,courier,tracking,shipCost,custom?'Pengiriman sesuai hasil pengerjaan.':'Pengiriman produk industri.',shipAt,recvAt,stamp(created));
   }
   if(refunded){exec('INSERT INTO refund_requests(order_id,reason,amount,status,admin_note,created_at,resolved_at,resolved_by) VALUES (?,?,?,?,?,?,?,?)',id,'Pembatalan sebelum pemrosesan produk',total,'refunded','Pembayaran telah dikembalikan dan alokasi barang dilepas.',stamp(fromDate(created,3)),stamp(fromDate(created,5)),adminId);}
   if(recordIndex%25===0&&status==='completed'){
    // Keep open and in-review cases in the initial admin queue for a useful end-to-end walkthrough.
    const cStatus=recordIndex===125?'open':recordIndex===100?'review':'resolved';
    const reply=cStatus==='open'?'':cStatus==='review'?'Tim BLESS sedang meninjau foto dan kondisi kemasan. Mohon informasi tambahan jika ada.':'Sudah dilakukan pengecekan dan tindak lanjut pengemasan.';
    exec('INSERT INTO complaints(order_id,kind,description,status,admin_reply,created_at,resolved_at) VALUES(?,?,?,?,?,?,?)',id,'Pengiriman','Kemasan penyok saat diterima; produk masih berfungsi.',cStatus,reply,stamp(fromDate(created,9)),cStatus==='resolved'?stamp(fromDate(created,10)):null);
   }
   if(recordIndex>135&&recordIndex%3===0){insertNotice.run(customers[client][1],`Pembaruan pesanan ${code}`,`Status pesanan ${code}: ${postStatus}.`,'order_status',code,'queued',stamp(created));}
   if(recordIndex%5===0){insertAudit.run('admin@bless.example',status==='pending'?'order_received':'order_processed',code,`Pesanan ${status}; total Rp${total}`,stamp(created));}
   cutoffs[status]++;numOrders++;
   return id;
  }
  for(let m=0;m<12;m++){
   const y=monthStart.getUTCFullYear(),month=monthStart.getUTCMonth()+m;
   const last=(m===11),dayLimit=last?Math.max(1,now.getUTCDate()-1):27;
   const quantity=12+(m%3);
   for(let i=0;i<quantity;i++){
    const n=numOrders+1;
    const d=1+((i*5+m*7)%dayLimit);
    const created=utc(y,month,d,8+(i%8));
    const client=n%4===0?0:1+((n*7)%9);
    let status=statusFor(created,n);
    if(m===11&&i===quantity-1)status='submitted';
    if(m===11&&i===quantity-2)status='pending';
    const itemsCount=n%7===0?3:n%3===0?2:1;
    const choices=Array.from({length:itemsCount},(_,ix)=>products[(n*5+ix*3+m)%products.length]);
    const lines=choices.map((p,j)=>({productId:p.id,sku:p.sku,name:p.name,qty:1+((n+j)%4),price:p.price}));
    addOrder({recordIndex:n,created,client,lines,status});
   }
  }
  // A recent order specifically for the signed-in customer, visible under Pesanan Saya.
  const mainPendingDate=fromDate(now,-1);
  addOrder({recordIndex:numOrders+1,created:mainPendingDate,client:0,lines:[{productId:products[0].id,sku:products[0].sku,name:products[0].name,price:products[0].price,qty:2}],status:'submitted'});
  // One awaiting shipping-quote and one paid order on other customer accounts for admin queues.
  addOrder({recordIndex:numOrders+1,created:fromDate(now,-1),client:3,lines:[{productId:products[1].id,sku:products[1].sku,name:products[1].name,price:products[1].price,qty:3}],status:'pending'});
  addOrder({recordIndex:numOrders+1,created:fromDate(now,-3),client:5,lines:[{productId:products[5].id,sku:products[5].sku,name:products[5].name,price:products[5].price,qty:1}],status:'confirmed'});
  // Custom, regrinding, requests for clarification, approved revisions and quotations.
  const rfqTemplates=[
   ['Custom End Mill Ø11,7 mm','Cutting Tools','Custom carbide end mill diameter 11,7 mm; 4 flute; panjang potong 24 mm; toleransi ±0,02 mm.',8,1100000,2300000,'custom'],
   ['Resharpening End Mill Carbide Ø10 mm','Regrinding','Pengasahan ulang 10 pcs end mill carbide 4 flute, ujung mata potong sudah aus.',10,450000,900000,'regrinding'],
   ['Tool Holder HSK63A khusus','Tool Holding','HSK63A holder bore 16 mm dengan runout maksimum 0,005 mm.',4,4300000,7500000,'custom'],
   ['Thread Plug Gauge M12 custom','Measuring Tools','GO/NO GO gauge untuk ulir M12×1,75 kelas 6H, kalibrasi sesuai kebutuhan.',2,1000000,2100000,'custom'],
   ['Perbaikan cutting tool Ø8 mm','Regrinding','Penajaman kembali drill carbide diameter 8 mm, 12 pcs.',12,600000,1250000,'regrinding'],
   ['Insert holder berdasarkan gambar','Tool Holding','Pembuatan adaptor tool holder untuk insert turning, berdasarkan drawing dan ukuran fixture.',3,1500000,3000000,'custom'],
  ];
  let rfqCount=0;const rfqAccepted=[];
  for(let m=0;m<12;m++){
   for(let k=0;k<4;k++){
    rfqCount++;
    const n=rfqCount,t=rfqTemplates[(n+m)%rfqTemplates.length];
    const isRecent=m===11;
    const created=utc(monthStart.getUTCFullYear(),monthStart.getUTCMonth()+m,2+(k*6)%20,10+k);
    const cl=n%3===0?0:1+((n*5)%9);
    let status=isRecent?['new','review','quoted','revision'][k]:(n%7===0?'rejected':n%3===0?'accepted':n%3===1?'quoted':'review');
    const rev=status==='revision'||(status==='accepted'&&n%2===0)?2:1;
    const code=`RFQ-${created.getUTCFullYear()}-${String(n).padStart(5,'0')}`;
    const submit=insertRf.run(code,cl===0?customerId:null,customers[cl][0],customers[cl][1],customers[cl][3],customers[cl][2],t[0],t[1],t[2],t[3],t[4],t[5],day(fromDate(created,24)),'Kebutuhan dari tim produksi dan procurement.',status,rev,t[6],stamp(created),stamp(fromDate(created,Math.min(4,Math.max(0,(now-created)/86400000-2)))));
    const rfqId=Number(submit.lastInsertRowid);
    if(status==='quoted'||status==='accepted'||status==='revision'){
     const quotedAt=stamp(fromDate(created,2));const amt=t[4]+(n%4)*135000;
     if(rev===2)insertQuote.run(rfqId,1,amt-125000,14,'Estimasi awal, sebelum revisi teknis.','superseded',1,t[2],day(fromDate(created,16)),stamp(fromDate(created,1)));
     const latest=insertQuote.run(rfqId,rev,amt,7+(n%4)*5,'Harga berdasarkan gambar dan spesifikasi disepakati.',status==='accepted'?'accepted':status==='revision'?'revision':'sent',rev,t[2],day(fromDate(created,16)),quotedAt);
     if(status==='accepted'){
      exec('INSERT INTO design_approvals(rfq_id,quote_id,design_revision,spec_snapshot,buyer_email,approved_at) VALUES(?,?,?,?,?,?)',rfqId,Number(latest.lastInsertRowid),rev,t[2],customers[cl][1],stamp(fromDate(created,3)));
      rfqAccepted.push({rfqId,created,client:cl,template:t,amount:amt});
     }
    }
    if(['review','revision'].includes(status)){
     exec('INSERT INTO rfq_messages(rfq_id,sender,body,created_at) VALUES(?,?,?,?)',rfqId,'admin',status==='revision'?'Mohon lampirkan desain revisi terbaru sebelum harga ditetapkan.':'Mohon konfirmasi jenis material benda kerja dan toleransi yang diperlukan.',stamp(fromDate(created,1)));
    }
    if(cl===0&&n%4===0){
     const stored=`seed-drawing-${String(n).padStart(3,'0')}.dxf`;
     fs.mkdirSync(uploadsDir,{recursive:true});
     fs.writeFileSync(path.join(uploadsDir,stored),demoDxf,{encoding:'utf8',mode:0o600});
     exec('INSERT INTO rfq_files(rfq_id,original_name,stored_name,mime,byte_size,revision,created_at) VALUES(?,?,?,?,?,?,?)',rfqId,`drawing-${String(n).padStart(3,'0')}.dxf`,stored,'.dxf',Buffer.byteLength(demoDxf),1,stamp(created));
    }
    if(isRecent)insertNotice.run(customers[cl][1],`Permintaan spesifikasi ${code}`,`Status: ${status}. Tim BLESS akan memberikan informasi berikutnya.`,'rfq_update',code,'queued',stamp(created));
    if(n%3===0)insertAudit.run('admin@bless.example','rfq_review',code,`Evaluasi ${t[0]}`,stamp(fromDate(created,1)));
   }
  }
  // Convert accepted RFQs to actual paid Sales Orders tied to their approved drawings.
  for(let k=0;k<rfqAccepted.length;k++){
   const r=rfqAccepted[k];if(r.created>fromDate(now,-18))continue;
   const baseNumber=numOrders+1;
   addOrder({recordIndex:baseNumber,created:fromDate(r.created,4),client:r.client,rfqId:r.rfqId,custom:true,lines:[{productId:null,sku:`CUSTOM-${r.rfqId}`,name:r.template[0],qty:r.template[3],price:Math.ceil(r.amount/r.template[3])}],status:'completed'});
  }
  // Warehouse receipts for several ready products, and a supplier PO history for pre-orders.
  const supplierRows=[['PT Distribusi Teknik Nusantara','sales@distribusi-teknik.example'],['CV Presisi Komponen','order@presisi-komponen.example'],['PT Tooling Jaya','purchasing@tooling-jaya.example']];
  const supplierIds=supplierRows.map(([name,mail])=>Number(exec('INSERT INTO suppliers(name,email) VALUES(?,?)',name,mail).lastInsertRowid));
  const poInsert=db.prepare('INSERT INTO supplier_pos(code,supplier_id,order_id,product_id,item_name,quantity,unit_cost,received_quantity,status,expected_at,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
  const paidOrders=all("SELECT id,code,created_at FROM orders WHERE payment_status='paid' ORDER BY id");
  for(let i=0;i<18;i++){
   const linked=paidOrders[(i*9)%paidOrders.length];
   const p=products[i%products.length];
   const received=i<15?8+(i%3)*4:0;
   const pDate=utc(monthStart.getUTCFullYear(),monthStart.getUTCMonth()+Math.min(i%12,11),5+(i%18));
   const expected=day(fromDate(pDate,14));
   const quantity=received||12;
   const po=poInsert.run(`PO-${pDate.getUTCFullYear()}-${String(i+1).padStart(5,'0')}`,supplierIds[i%3],linked?.id||null,p.fulfillment==='indent'?p.id:null,p.name,quantity,Math.floor(p.price*0.72),received,received===quantity?'received':'ordered',expected,stamp(pDate));
   // A supplier PO may be for a sold-to-order (non-stock) item, so its receipt is not always a warehouse stock movement.
   if(i%4===0)insertAudit.run('admin@bless.example','supplier_po',`PO-${i+1}`,`Pengadaan ${p.sku}`,stamp(pDate));
  }
  // Starting balance plus all paid allocations exactly reconcile with displayed stock.
  const stockMove=db.prepare('INSERT INTO stock_movements(product_id,order_id,delta,action,notes,created_at) VALUES(?,?,?,?,?,?)');
  for(const p of products){
   if(p.fulfillment==='indent')continue;
   const consumption=soldReady.get(p.id)||0;
   initialStock.set(p.id,p.stock+consumption);
   stockMove.run(p.id,null,p.stock+consumption,'initial_stock','Saldo awal dan stok pembelian periode sebelumnya',stamp(fromDate(oneYearStart,-2)));
  }
  for(const v of stockEvents.sort((a,b)=>a.at.localeCompare(b.at)))stockMove.run(v.productId,v.orderId,v.delta,v.action,v.notes,v.at);
  // A few low stock alerts for the admin dashboard, without altering payment history.
  for(const [sku,remaining] of [['BL-THM-M10',3],['BL-GAUGE-M10',4]]){
   const p=get('SELECT * FROM products WHERE sku=?',sku);if(!p||p.fulfillment!=='ready')continue;
   if(p.stock>remaining){const d=remaining-p.stock;exec('UPDATE products SET stock=? WHERE id=?',remaining,p.id);stockMove.run(p.id,null,d,'stock_opname','Penyesuaian hasil stok opname',stamp(fromDate(now,-2)));}
  }
  exec("INSERT INTO store_settings(key,value) VALUES('local_history_seed_v1',?)",day(now));
  db.exec('COMMIT');
  return {orders:numOrders,rfqs:rfqCount,customer:customers[0][1],stats:cutoffs};
 }catch(err){db.exec('ROLLBACK');throw err;}
};
