'use strict';
/* A single, role-aware RFQ workflow shared by storefront, tracking and admin. */
function bfRFQDate(value){
 if(!value)return '-';
 const text=String(value);
 const d=new Date(text.includes('T')?text:text.replace(' ','T')+'Z');
 return Number.isNaN(d.getTime())?text:d.toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'});
}
function bfRFQMeta(r){
 const expired=r.status==='quoted' && r.quote?.expires_at && new Date(r.quote.expires_at)<new Date();
 const who=r.awaiting_party||(r.status==='quoted'?'customer':r.status==='review' && r.messages?.at(-1)?.sender==='admin'?'customer':'admin');
 if(r.status==='accepted')return {kind:'closed',label:'Disetujui',note:'Penawaran sudah diterima. Proses selanjutnya berada di Pesanan.',adminAction:r.order?'Lihat Pesanan':'Lihat Riwayat',customerAction:'Lihat Pesanan'};
 if(r.status==='rejected')return {kind:'closed',label:'Ditolak',note:'Penawaran telah ditolak. RFQ ini tidak menerima penawaran baru.',adminAction:'Lihat Riwayat',customerAction:'Lihat Riwayat'};
 if(expired)return {kind:'admin',label:'Perlu pembaruan',note:'Masa berlaku penawaran habis. Admin perlu mengirim penawaran baru sebelum pelanggan dapat menyetujui.',adminAction:'Perbarui Penawaran',customerAction:'Menunggu penawaran baru'};
 if(r.status==='quoted')return {kind:'customer',label:'Menunggu pelanggan',note:'Penawaran sudah dikirim dan terkunci. Pelanggan perlu menyetujui, meminta revisi, atau menolak.',adminAction:'Lihat Penawaran',customerAction:'Tanggapi Penawaran'};
 if(r.status==='review' && who==='customer')return {kind:'customer',label:'Menunggu klarifikasi',note:'BLESS meminta informasi tambahan. Menunggu jawaban pelanggan sebelum membuat penawaran.',adminAction:'Lihat Klarifikasi',customerAction:'Balas Klarifikasi'};
 if(r.status==='revision')return {kind:'admin',label:'Revisi perlu ditinjau',note:'Pelanggan meminta perubahan. Admin perlu meninjau dan mengirim penawaran versi baru.',adminAction:'Tanggapi Revisi',customerAction:'Menunggu revisi penawaran'};
 if(r.status==='review')return {kind:'admin',label:'Perlu ditindaklanjuti',note:'Jawaban pelanggan telah diterima. Admin dapat menyusun penawaran atau meminta klarifikasi lain.',adminAction:'Lanjutkan Peninjauan',customerAction:'Menunggu BLESS'};
 return {kind:'admin',label:'RFQ baru',note:'Permintaan masuk dan perlu diperiksa BLESS.',adminAction:'Tinjau RFQ',customerAction:'Menunggu BLESS'};
}
function bfRFQChip(r){const x=bfRFQMeta(r);return `<span class="bf-rfq-chip bf-rfq-${r.status==='rejected'?'declined':x.kind}">${esc(x.label)}</span>`;}
function bfRFQQuoteHistory(r){
 const rows=(r.quote_history||[]);
 if(!rows.length)return '<p class="muted small">Belum ada penawaran yang diterbitkan.</p>';
 const labels={sent:'Menunggu tanggapan',revision:'Diminta revisi',superseded:'Diganti versi baru',accepted:'Diterima'};
 return `<div class="bf-rfq-quote-history">${rows.map(q=>`<div class="bf-rfq-history-row"><span><b>Penawaran Rev${Number(q.version)}</b><small> · Desain Rev${Number(q.design_revision||1)}</small><small class="bf-rfq-history-date">${bfRFQDate(q.created_at)}</small></span><span>${rupiah(q.amount)}<small>${esc(labels[q.status]||q.status)}</small><small>Estimasi ${Number(q.lead_days)} hari kerja${q.notes?` · ${esc(q.notes)}`:''}</small></span></div>`).join('')}</div>`;
}
function bfRFQMessages(r){return (r.messages||[]).length?`<div class="bf-rfq-thread">${r.messages.map(m=>`<div class="bf-rfq-message ${m.sender==='admin'?'bf-from-admin':'bf-from-customer'}"><b>${m.sender==='admin'?'BLESS':'Pelanggan'}</b><p>${esc(m.body)}</p><small>${esc(m.created_at)}</small></div>`).join('')}</div>`:'<p class="muted small">Belum ada percakapan untuk RFQ ini.</p>';}
function bfRFQField(label,name,value='',type='text',attrs=''){return `<div class="field"><label>${esc(label)}</label><input name="${name}" type="${type}" ${attrs} value="${esc(value)}"></div>`;}

const bfRFQAdminContentPrevious=adminContent;
adminContent=function(){
 if(S.adminTab!=='rfqs')return bfRFQAdminContentPrevious();
 const records=[...(S.adminData.rfqs||[])];
 const order={admin:0,customer:1,closed:2};
 records.sort((a,b)=>order[bfRFQMeta(a).kind]-order[bfRFQMeta(b).kind]||b.id-a.id);
 const tally={admin:0,customer:0,closed:0};records.forEach(r=>tally[bfRFQMeta(r).kind]++);
 return `<div class="bf-rfq-page"><h1>Permintaan RFQ & Custom</h1><p class="subtitle">Status penawaran dan tindakan yang perlu dilakukan. Penawaran aktif terkunci sampai pelanggan merespons.</p>
 <div class="bf-rfq-kpis"><div class="bf-rfq-stat bf-admin-stat"><small>Perlu aksi BLESS</small><b>${tally.admin}</b></div><div class="bf-rfq-stat bf-customer-stat"><small>Menunggu pelanggan</small><b>${tally.customer}</b></div><div class="bf-rfq-stat bf-done-stat"><small>Sudah ditutup</small><b>${tally.closed}</b></div></div>
 <div class="admin-panel bf-rfq-table-scroll"><table class="data-table bf-rfq-table"><thead><tr><th>Nomor RFQ</th><th>Pelanggan</th><th>Permintaan</th><th>Qty</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${records.map(r=>{const s=bfRFQMeta(r);return `<tr><td><b>${esc(r.code)}</b><small>${bfRFQDate(r.created_at)}</small></td><td>${esc(r.name)}<small>${esc(r.email)}</small></td><td>${esc(r.title)}</td><td>${Number(r.quantity)}</td><td>${bfRFQChip(r)}</td><td>${r.status==='accepted'&&r.order?`<button class="bf-rfq-action bf-rfq-action-neutral" data-action="rfq-open-order" data-code="${esc(r.order.code)}" type="button">Lihat Pesanan</button>`:`<button class="bf-rfq-action ${s.kind==='admin'?'bf-rfq-action-primary':'bf-rfq-action-neutral'}" data-action="rfq-view" data-id="${Number(r.id)}" type="button">${esc(s.adminAction)}</button>`}</td></tr>`;}).join('')||'<tr><td colspan="6">Belum ada permintaan RFQ.</td></tr>'}</tbody></table></div>
 </div>`;
};

rfqModal=function(r){
 const state=bfRFQMeta(r),canOffer=state.kind==='admin',canAsk=state.kind==='admin'&&r.status!=='quoted';
 const quote=r.quote;
 return `<div class="modal-box bf-rfq-modal" role="dialog" aria-modal="true" aria-label="Detail RFQ ${esc(r.code)}">
 <div class="bf-rfq-modal-head"><div><h2>RFQ ${esc(r.code)}</h2><p class="muted small">${esc(r.name)} · ${esc(r.company||r.email)} · ${esc(r.phone||'')}</p></div><button type="button" class="modal-close" data-action="modal-close" aria-label="Tutup RFQ">×</button></div>
 <div class="bf-rfq-modal-body"><div class="bf-rfq-banner bf-rfq-banner-${state.kind}">${bfRFQChip(r)}<p>${esc(state.note)}</p></div>
 <div class="info-box"><b>Permintaan:</b> ${esc(r.title)}<br><b>Kategori:</b> ${esc(r.category)}<br><b>Spesifikasi terbaru (Rev${Number(r.design_revision||1)}):</b> ${esc(r.specifications)}<br><b>Jumlah:</b> ${Number(r.quantity)}<br><b>Rentang anggaran:</b> ${r.budget_min!=null?rupiah(r.budget_min):'-'} – ${r.budget_max!=null?rupiah(r.budget_max):'-'}</div>
 <h3 class="bf-rfq-subtitle">Lampiran desain</h3><div id="rfq-file-list" class="small muted">Memuat lampiran...</div>
 ${quote?`<section class="bf-rfq-current-quote"><h3>Penawaran terakhir · Rev${Number(quote.version)}</h3><strong>${rupiah(quote.amount)}</strong><p>Estimasi ${Number(quote.lead_days)} hari kerja · Desain Rev${Number(quote.design_revision||1)}</p><p class="muted small">${esc(quote.notes||'')}</p><small>Berlaku sampai: ${bfRFQDate(quote.expires_at)}</small></section>`:''}
 ${r.order?`<section class="bf-rfq-closed-note"><b>Sales Order telah dibuat: ${esc(r.order.code)}</b><p>Pengelolaan pembayaran dan pengiriman dilanjutkan melalui menu Pesanan.</p><button class="outline-button" type="button" data-action="rfq-open-order" data-code="${esc(r.order.code)}">Lihat Pesanan</button></section>`:''}
 <details class="bf-rfq-history"><summary>Riwayat penawaran (${(r.quote_history||[]).length} versi)</summary>${bfRFQQuoteHistory(r)}</details>
 <h3 class="bf-rfq-subtitle">Riwayat klarifikasi</h3>${bfRFQMessages(r)}
 ${canOffer?`<section class="bf-rfq-edit-section"><h3>${state.adminAction==='Perbarui Penawaran'?'Perbarui penawaran':'Buat penawaran'}</h3><p class="muted small">Penawaran yang dikirim akan dikunci sampai pelanggan mengambil keputusan. Revisi hanya setelah diminta pelanggan atau masa berlaku habis.</p><form id="quote-form" class="ops-form"><input type="hidden" name="id" value="${Number(r.id)}"><div class="form-grid">${bfRFQField('Harga penawaran total (Rp)','amount',quote?.amount||'','number','required min="1"')}${bfRFQField('Estimasi pengerjaan (hari kerja)','lead_days',quote?.lead_days||14,'number','required min="1" max="730"')}<div class="field full"><label>Catatan penawaran</label><textarea name="notes" maxlength="2000" placeholder="Spesifikasi final, harga, dan ketentuan...">${esc(quote?.notes||'')}</textarea></div></div><button class="orange-button mt20" type="submit">Kirim Penawaran</button></form></section>`:''}
 ${canAsk?`<details class="bf-rfq-clarify"><summary>Perlu informasi tambahan? Kirim klarifikasi</summary><form id="op-admin-rfq-message" class="ops-form"><input type="hidden" name="id" value="${Number(r.id)}"><div class="field"><label>Pertanyaan untuk pelanggan</label><textarea name="message" required maxlength="1200" placeholder="Sebutkan detail dimensi atau lampiran yang dibutuhkan"></textarea></div><button type="submit" class="outline-button mt20">Kirim Klarifikasi</button></form></details>`:''}
 ${state.kind==='customer'?'<div class="bf-rfq-readonly">Menunggu tanggapan pelanggan. Tidak ada perubahan harga atau spesifikasi yang dapat dikirim dari admin pada tahap ini.</div>':''}
 ${r.status==='rejected'?'<div class="bf-rfq-readonly">Permintaan telah ditolak dan ditutup. Riwayat tetap tersedia untuk pemeriksaan.</div>':''}
 </div></div>`;
};

const bfRFQCustomerDetailPrevious=trackDetail;
trackDetail=function(r,isRFQ){
 if(!isRFQ)return bfRFQCustomerDetailPrevious(r,false);
 const state=bfRFQMeta(r),q=r.quote;
 const mayDecide=r.status==='quoted'&&state.kind==='customer';
 const canReply=r.status==='review'&&r.awaiting_party==='customer';
 const mayAmend=!['quoted','accepted','rejected'].includes(r.status)&&!canReply;
 return `<div class="result-box bf-rfq-customer-view"><div class="bf-rfq-customer-title"><div><h2>${esc(r.code)}</h2><small>Pengajuan ${bfRFQDate(r.created_at)}</small></div>${bfRFQChip(r)}</div>
 <div class="bf-rfq-banner bf-rfq-banner-${state.kind}"><b>${state.kind==='admin'?'Menunggu BLESS':state.kind==='customer'?'Perlu tanggapan pelanggan':'RFQ ditutup'}</b><p>${esc(state.note)}</p></div>
 <div class="detail-line"><span>Permintaan</span><b>${esc(r.title)}</b></div><div class="detail-line"><span>Jumlah</span><b>${Number(r.quantity)} unit</b></div><div class="detail-line"><span>Spesifikasi terbaru (Rev${Number(r.design_revision||1)})</span><b>${esc(r.specifications)}</b></div>
 ${r.files?.length?`<div class="detail-line"><span>File desain</span><b>${r.files.map(f=>`${esc(f.original_name)} (Rev${Number(f.revision||1)})`).join(', ')}</b></div>`:''}
 ${q?`<div class="quote-box bf-rfq-customer-quote"><h3>Penawaran terakhir · Rev${Number(q.version)}</h3><strong>${rupiah(q.amount)}</strong><p>Estimasi ${Number(q.lead_days)} hari kerja · Desain Rev${Number(q.design_revision||1)}</p><p>${esc(q.notes||'')}</p><small>Berlaku sampai ${bfRFQDate(q.expires_at)}</small>
 ${mayDecide?`<div class="quote-actions"><button type="button" class="orange-button" data-action="quote-accept">Setujui & Buat Pesanan</button><button type="button" class="outline-button" data-action="quote-revision">Minta Revisi</button><button type="button" class="outline-button" data-action="quote-reject">Tolak Penawaran</button></div>`:''}</div>`:''}
 ${r.order?`<section class="bf-rfq-closed-note"><h3>Pesanan sudah dibuat</h3><p>Nomor Sales Order <b>${esc(r.order.code)}</b>. Lanjutkan pembayaran dan pengiriman di Pesanan.</p><button type="button" class="navy-button" data-action="rfq-open-order" data-code="${esc(r.order.code)}">Lihat Pesanan</button></section>`:''}
 <details class="bf-rfq-history"><summary>Riwayat penawaran (${(r.quote_history||[]).length} versi)</summary>${bfRFQQuoteHistory(r)}</details>
 <section class="ops-card"><h3>Riwayat komunikasi</h3>${bfRFQMessages(r)}
 ${canReply?`<form id="op-rfq-message" class="ops-form"><div class="field"><label>Balasan untuk BLESS</label><textarea name="message" required maxlength="1200" placeholder="Jawab pertanyaan teknis dari BLESS..."></textarea></div><button class="orange-button mt20" type="submit">Kirim Balasan</button></form>`:''}
 ${mayAmend?`<details class="bf-rfq-clarify"><summary>Perbarui spesifikasi / file desain</summary><form id="op-rfq-revision" class="ops-form"><div class="field"><label>Spesifikasi revisi</label><textarea name="specifications" required>${esc(r.specifications)}</textarea></div><div class="field"><label>Catatan perubahan</label><textarea name="note"></textarea></div><div class="field"><label>Gambar teknik terbaru (opsional)</label><input type="file" id="op-rfq-files" name="files" multiple accept=".dwg,.dxf,.step,.stp,.iges,.igs,.stl,.pdf,.png,.jpg,.jpeg,.zip"></div><button class="outline-button mt20" type="submit">Kirim Revisi Spesifikasi</button></form></details>`:''}
 ${state.kind==='customer'&&!canReply&&!mayDecide?'<p class="muted small">Menunggu tim BLESS mengirimkan penawaran yang diperbarui.</p>':''}
 </section></div>`;
};

// Moves a completed RFQ directly into the existing Pesanan module, not a second RFQ transaction editor.
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-action="rfq-open-order"]');if(!button)return;
 event.preventDefault();event.stopImmediatePropagation();
 const code=button.dataset.code;
 try{
  if(S.me?.role==='admin'){
   S.modal=null;S.adminTab='orders';await loadAdmin('orders');
   const order=S.adminData.orders?.find(x=>x.code===code);
   if(order){S.opsOrderId=order.id;S.modal=orderModal(order);render();}
   else toast('Pesanan tidak ditemukan di daftar admin.',true);
  }else{
   const email=S.trackParams?.email||S.me?.email;
   if(!email)throw Error('Email pemesan tidak tersedia.');
   S.trackType='order';S.trackParams={type:'order',code,email};S.track=null;
   go('/track?type=order&code='+encodeURIComponent(code));
   S.track=await api('/api/track?'+new URLSearchParams({type:'order',code,email}));render();
  }
 }catch(e){toast(e.message,true)}
},true);
