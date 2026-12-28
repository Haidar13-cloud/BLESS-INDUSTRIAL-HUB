 'use strict';
/* Dashboard grafik + status operasional, tanpa duplikasi tombol shortcut sidebar. */
function bdStat(label,value,detail){return `<div class="bd-stat"><span>${esc(label)}</span><strong>${esc(value)}</strong>${detail?`<small>${esc(detail)}</small>`:''}</div>`;}
function bdBars(rows,field,tone){
 if(!rows?.length)return '<p class="muted small">Belum ada data untuk periode ini.</p>';
 const max=Math.max(1,...rows.map(v=>Number(v[field]||0)));
 return `<div class="bd-chart" role="img" aria-label="Grafik ${field==='revenue'?'penjualan terbayar':'jumlah pesanan'} selama 12 bulan">${rows.map((m,i)=>{
  const val=Number(m[field]||0),height=Math.max(2,Math.round(val/max*100));
  const label=new Date(m.month+'-01T00:00:00Z').toLocaleDateString('id-ID',{month:'short',timeZone:'UTC'});
  const info=field==='revenue'?rupiah(val):val+' pesanan';
  return `<div class="bd-column" title="${esc(m.month+' · '+info)}"><span class="bd-column-val">${i%3===0||i===rows.length-1?esc(field==='revenue'?Math.round(val/1000000*10)/10+'jt':val):''}</span><span class="bd-bar-track"><span class="bd-bar bd-bar-${tone}" style="height:${height}%"></span></span><small>${esc(label)}</small></div>`;
 }).join('')}</div>`;
}
function bdRecentOrders(list){if(!list?.length)return '<p class="muted small">Belum ada pesanan.</p>';return `<div class="bd-recent">${list.map(o=>`<div class="bd-recent-item"><div><b>${esc(o.code)}</b><small>${esc(o.buyer_name)} · ${date(o.created_at)}</small></div><span>${rupiah(o.total)}</span><span class="bd-order-status">${statusChip(o.status)}</span></div>`).join('')}</div>`;}
const bdPreviousContent=adminContent;
adminContent=function(){
 if(S.adminTab!=='overview')return bdPreviousContent();
 const d=S.adminData.overview;
 if(!d)return `<div class="bd-dashboard"><h1>Dashboard Operasional</h1><div class="admin-panel">Memuat data transaksi...</div></div>`;
 const rev=Number(d.paid?.amount||0);
 return `<div class="bd-dashboard"><div class="bd-heading"><div><h1>Dashboard Operasional</h1></div><span class="bd-period">12 bulan terakhir</span></div>
 <div class="bd-stat-grid">
  ${bdStat('Penjualan terbayar',rupiah(rev),'')}
  ${bdStat('Pesanan tercatat',Number(d.orders?.count||0),'')}
  ${bdStat('RFQ perlu ditinjau',Number(d.waiting?.count||0),'')}
  ${bdStat('Pembayaran perlu dicek',Number(d.needs_payment?.count||0),'')}
 </div>
 <div class="bd-chart-grid">
  <section class="bd-panel"><div class="bd-panel-heading"><div><h2>Tren Penjualan</h2></div><span class="bd-legend bd-legend-orange">Penjualan</span></div>${bdBars(d.monthly,'revenue','orange')}</section>
  <section class="bd-panel"><div class="bd-panel-heading"><div><h2>Volume Pesanan</h2></div><span class="bd-legend bd-legend-navy">Pesanan</span></div>${bdBars(d.monthly,'orders','navy')}</section>
 </div>
 <div class="bd-bottom-grid"><section class="bd-panel"><div class="bd-panel-heading"><div><h2>Aktivitas Pesanan Terbaru</h2></div></div>${bdRecentOrders(d.latest_orders)}</section>
 <section class="bd-panel"><div class="bd-panel-heading"><div><h2>Perhatian Operasional</h2></div></div>
  <div class="bd-alerts"><div><span>Stok perlu diisi ulang</span><b>${Number(d.low_stock?.count||0)} produk</b></div><div><span>Pesanan sedang diproses</span><b>${Number(d.processing?.count||0)} pesanan</b></div><div><span>RFQ menunggu respons</span><b>${Number(d.waiting?.count||0)} RFQ</b></div></div></section></div>
 </div>`;
};
// Admin may be re-rendered after an API fetch; retain *sidebar* scroll offset only.
// Do not scroll the sidebar automatically to center the active menu.
const bdRenderBefore=render;
render=function(...args){
 const candidate=document.querySelector('.bf-admin-nav-scroll');
 const previous=(candidate && typeof candidate.querySelectorAll==='function') ? candidate : document.querySelector('.bf-admin-side');
 const offset=previous?{top:previous.scrollTop,left:previous.scrollLeft}:null;
 const result=bdRenderBefore(...args);
 const nextCandidate=document.querySelector('.bf-admin-nav-scroll');
 const next=(nextCandidate && typeof nextCandidate.querySelectorAll==='function') ? nextCandidate : document.querySelector('.bf-admin-side');
 if(next&&offset){next.scrollTop=offset.top;next.scrollLeft=offset.left;}
 return result;
};


/* One Pesanan workspace: tab navigation in the content, no duplicate sidebar submenu. */
const bfOrdersViewBefore=adminContent;
adminContent=function(...args){
 const content=bfOrdersViewBefore(...args);
 if(!['orders','rfqs','suppliers'].includes(S.adminTab))return content;
 const tabs=[['orders','Pesanan'],['suppliers','Pre Order'],['rfqs','RFQ / Custom']];
 return `<div class="bf-orders-workspace"><nav class="bf-orders-tabs" aria-label="Jenis pesanan" role="tablist">${tabs.map(([tab,label])=>`<button type="button" role="tab" class="bf-orders-tab ${S.adminTab===tab?'active':''}" data-action="admin-tab" data-tab="${tab}" aria-selected="${S.adminTab===tab?'true':'false'}">${label}</button>`).join('')}</nav><section class="bf-orders-content" aria-label="${esc(tabs.find(([key])=>key===S.adminTab)?.[1]||'Pesanan')}">${content}</section></div>`;
};

/* Switch only the main content while keeping the sidebar DOM and scroll position intact.
   Menu clicks never auto-center, animate, or reset the sidebar. */
const bfMenuClickBefore=handleClick;
handleClick=async function(event){
 const btn=event.target.closest?.('[data-action="admin-tab"]');
 if(location.pathname!=='/admin'||!btn)return bfMenuClickBefore(event);
 event.preventDefault();
 const tab=btn.dataset.tab;
 if(!['overview','orders','rfqs','suppliers','products','inventory','payments','reports','notifications','settings'].includes(tab))return;
 S.adminTab=tab;S.modal=null;
 const main=document.querySelector('.bf-admin-main');
 const navCandidate=document.querySelector('.bf-admin-nav-scroll');
 const sidebar=(navCandidate && typeof navCandidate.querySelectorAll==='function') ? navCandidate : document.querySelector('.bf-admin-side');
 const existingMain=main;
 if(main){
  main.innerHTML=adminContent();
  sidebar?.querySelectorAll('[data-action="admin-tab"]').forEach(x=>{
   const active=x.dataset.tab===(['orders','rfqs','suppliers'].includes(tab)?'orders':tab);
   x.classList.toggle('active',active);
   if(active)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');
  });
 }else render();
 // No scrollIntoView and no smooth motion. Keep the sidebar at its existing scroll offset.
 scrollTo(0,0);
 try{
  if(tab==='reports'){
   const [reportData,complaintData]=await Promise.all([api('/api/admin/reports'),api('/api/admin/complaints')]);
   S.adminData.reports=reportData;
   S.adminData.complaints=complaintData;
  }else{
   const endpoints={overview:'/api/admin/overview',orders:'/api/admin/orders',rfqs:'/api/admin/rfqs',products:'/api/admin/products',inventory:'/api/admin/inventory',payments:'/api/admin/payments',suppliers:'/api/admin/suppliers',notifications:'/api/admin/notifications',settings:'/api/admin/store/settings'};
   const response=await api(endpoints[tab]);
   if(tab==='overview')S.adminData.overview=response;
   else if(tab==='orders'||tab==='rfqs'||tab==='products')S.adminData[tab]=response[tab];
   else S.adminData[tab==='settings'?'store':tab]=response;
  }
  if(location.pathname==='/admin' && S.adminTab===tab){
   const fresh=document.querySelector('.bf-admin-main');
   if(fresh&&fresh===existingMain)fresh.innerHTML=adminContent();
   else render();
  }
 }catch(error){toast(error.message,true);}
};
