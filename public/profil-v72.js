'use strict';
/* BLESS v7.2 - isi dashboard admin dan profil pelanggan. Sidebar dan alur data tidak diubah. */
(function(){
  /* ---------- Bagian bersama ---------- */
  const dot = (label, tone) => `<span class="pf-status pf-${tone}">${esc(label)}</span>`;
  const ORDER_TONE = { pending: 'wait', confirmed: 'run', processing: 'run', shipped: 'run', completed: 'ok', cancelled: 'off' };
  const ORDER_STATUS = [['pending', 'Menunggu pembayaran'], ['confirmed', 'Siap diproses'], ['processing', 'Sedang diproses'], ['shipped', 'Dikirim'], ['completed', 'Selesai'], ['cancelled', 'Dibatalkan']];
  const orderLabel = Object.fromEntries(ORDER_STATUS);
  const orderDot = o => dot(orderLabel[o.status] || o.status, ORDER_TONE[o.status] || 'off');
  const head = (title, text = '', side = '') => `<div class="pf-head"><div><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div>${side}</div>`;
  const block = (title, body, side = '') => `<section class="pf-block"><div class="pf-block-head"><h2>${title}</h2>${side}</div>${body}</section>`;
  const loading = title => head(title) + '<p class="pf-empty">Memuat data</p>';
  const two = (top, bottom) => `<span class="pf-two">${top}<small>${bottom}</small></span>`;
  const number = n => Number(n || 0).toLocaleString('id-ID');
  const monthName = (key, style = 'short') => new Date(key + '-01T00:00:00Z').toLocaleDateString('id-ID', { month: style, year: style === 'long' ? 'numeric' : undefined, timeZone: 'UTC' });
  const shortRp = n => n >= 1e6 ? 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : rupiah(n);

  // Kolom: [judul, isi(baris), kelas]
  const table = (cols, rows, empty = 'Belum ada data') => rows.length
    ? `<div class="pf-scroll"><table class="pf-table"><thead><tr>${cols.map(c => `<th class="${c[2] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td class="${c[2] || ''}">${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<p class="pf-empty">${empty}</p>`;

  /* Daftar dengan pencarian, saringan, dan halaman. Pilihan diingat selama web terbuka. */
  const lists = {};
  function listBody(key){
    const L = lists[key], q = L.q.trim().toLowerCase();
    const rows = L.rows.filter(r => (!L.filter || L.test(r, L.filter)) && (!q || L.text(r).toLowerCase().includes(q)));
    const pages = Math.max(1, Math.ceil(rows.length / L.size));
    L.page = Math.min(L.page, pages);
    const from = (L.page - 1) * L.size, shown = rows.slice(from, from + L.size);
    const turn = (step, label, off) => `<button type="button" class="pf-page" data-pf-page="${step}" ${off ? 'disabled' : ''}>${label}</button>`;
    const foot = pages > 1 ? `<div class="pf-pages"><span>${from + 1}–${from + shown.length} dari ${rows.length}</span><span>${turn(-1, 'Sebelumnya', L.page === 1)}${turn(1, 'Berikutnya', L.page === pages)}</span></div>` : '';
    return L.draw(shown) + foot;
  }
  function list(key, options){
    lists[key] = { q: '', filter: '', page: 1, size: 12, ...lists[key], ...options };
    const L = lists[key];
    const filters = L.filters ? `<div class="pf-filters" role="group" aria-label="Saring">${[['', 'Semua'], ...L.filters].map(([value, label]) => `<button type="button" data-pf-filter="${value}" aria-pressed="${L.filter === value}">${label}</button>`).join('')}</div>` : '<span></span>';
    return `<div class="pf-list" data-pf-list="${key}"><div class="pf-tools">${filters}<label class="pf-search">${blIcon('search', 16)}<input type="search" value="${esc(L.q)}" placeholder="${L.hint}" aria-label="${L.hint}"></label></div><div class="pf-list-body">${listBody(key)}</div></div>`;
  }
  const redraw = box => { box.querySelector('.pf-list-body').innerHTML = listBody(box.dataset.pfList); };
  document.addEventListener('input', event => {
    const box = event.target.closest('[data-pf-list]');
    if (!box || !event.target.closest('.pf-search')) return;
    Object.assign(lists[box.dataset.pfList], { q: event.target.value, page: 1 });
    redraw(box);
  });
  document.addEventListener('click', event => {
    const box = event.target.closest('[data-pf-list]');
    if (!box) return;
    const L = lists[box.dataset.pfList], filter = event.target.closest('[data-pf-filter]'), page = event.target.closest('[data-pf-page]');
    if (filter) {
      Object.assign(L, { filter: filter.dataset.pfFilter, page: 1 });
      box.querySelectorAll('[data-pf-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === filter)));
      redraw(box);
    } else if (page) {
      L.page += Number(page.dataset.pfPage);
      redraw(box);
      if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  });

  /* ---------- Grafik penjualan: garis pada kisi, tabel bulan di bawahnya ---------- */
  function salesChart(months){
    const max = Math.max(1, ...months.map(m => Number(m.revenue)));
    const step = [1e6, 2e6, 5e6, 1e7, 2e7, 5e7, 1e8, 2e8, 5e8].find(s => max / s <= 5) || max / 4;
    const top = Math.ceil(max / step) * step, n = months.length;
    const x = i => (i + .5) / n * 100, y = v => 100 - v / top * 100;
    const point = i => `${x(i)} ${y(months[i].revenue)}`;
    const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
    const solid = months.slice(0, -1).map((_, i) => point(i)).join(' L');
    return `<div class="pf-chart" data-pf-chart='${esc(JSON.stringify(months))}' tabindex="0" role="img" aria-label="Penjualan terbayar per bulan, ${monthName(months[0].month, 'long')} sampai ${monthName(months[n - 1].month, 'long')}">
      <div class="pf-plot">
        ${ticks.map(t => `<span class="pf-tick" style="top:${y(t)}%"><i>${t ? number(t / 1e6) : 0}</i></span>`).join('')}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${solid}"/><path class="pf-partial" d="M${point(n - 2)} L${point(n - 1)}"/></svg>
        ${months.map((m, i) => `<span class="pf-dot ${i === n - 1 ? 'is-now' : ''}" style="left:${x(i)}%;top:${y(m.revenue)}%"></span>`).join('')}
        <span class="pf-cross" hidden></span><div class="pf-tip" hidden></div>
      </div>
      <table class="pf-strip"><thead><tr><th></th>${months.map((m, i) => `<th class="${i === n - 1 ? 'is-now' : ''}">${monthName(m.month)}</th>`).join('')}</tr></thead>
        <tbody><tr><th>Rp juta</th>${months.map(m => `<td>${(m.revenue / 1e6).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>`).join('')}</tr><tr><th>Pesanan</th>${months.map(m => `<td>${m.orders}</td>`).join('')}</tr></tbody></table>
    </div>`;
  }
  function showPoint(chart, index){
    const months = JSON.parse(chart.dataset.pfChart), m = months[index], cross = chart.querySelector('.pf-cross'), tip = chart.querySelector('.pf-tip');
    const left = (index + .5) / months.length * 100;
    chart.dataset.at = index;
    cross.hidden = tip.hidden = false;
    cross.style.left = left + '%';
    tip.innerHTML = `<b>${monthName(m.month, 'long')}</b><span>${rupiah(m.revenue)}</span><span>${m.orders} pesanan</span>`;
    tip.style.left = left + '%';
    tip.classList.toggle('is-left', index > months.length / 2);
  }
  const hidePoint = chart => chart.querySelectorAll('.pf-cross, .pf-tip').forEach(el => { el.hidden = true; });
  document.addEventListener('pointermove', event => {
    const plot = event.target.closest?.('.pf-plot');
    document.querySelectorAll('.pf-chart').forEach(chart => { if (!chart.contains(plot)) { if (document.activeElement !== chart) hidePoint(chart); } });
    if (!plot) return;
    const box = plot.getBoundingClientRect(), chart = plot.closest('.pf-chart'), n = JSON.parse(chart.dataset.pfChart).length;
    showPoint(chart, Math.max(0, Math.min(n - 1, Math.floor((event.clientX - box.left) / box.width * n))));
  });
  document.addEventListener('keydown', event => {
    const chart = event.target.closest?.('.pf-chart');
    if (!chart || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const n = JSON.parse(chart.dataset.pfChart).length;
    showPoint(chart, Math.max(0, Math.min(n - 1, Number(chart.dataset.at ?? n) + (event.key === 'ArrowRight' ? 1 : -1))));
  });
  document.addEventListener('focusout', event => { if (event.target.matches?.('.pf-chart')) hidePoint(event.target); });

  /* ---------- Admin ---------- */
  const ADMIN = {};
  const detailButton = o => `<button type="button" class="pf-button" data-action="order-view" data-id="${o.id}">Detail</button>`;

  ADMIN.overview = d => {
    const x = d.overview;
    if (!x) return loading('Dashboard');
    const months = x.monthly, now = months.at(-1), before = months.at(-2), n = months.length;
    const figures = [
      ['Penjualan 12 bulan', rupiah(x.paid?.amount), `${number(x.paid?.count)} pesanan terbayar`],
      [`Penjualan ${monthName(now.month, 'long').split(' ')[0]}`, rupiah(now.revenue), `Bulan lalu ${shortRp(before.revenue)}`],
      ['Pesanan masuk', number(x.orders?.count), `${now.orders} bulan ini`],
      ['Rata-rata per pesanan', rupiah(Math.round(Number(x.paid?.amount || 0) / Math.max(1, Number(x.paid?.count)))), 'Dari pesanan terbayar'],
    ];
    const tasks = [
      ['payments', 'Pembayaran belum diverifikasi', x.needs_payment?.count], ['rfqs', 'RFQ belum dijawab', x.waiting?.count],
      ['orders', 'Pesanan perlu diproses', x.processing?.count], ['inventory', 'Produk di batas stok minimum', x.low_stock?.count],
    ];
    return head('Dashboard', `${monthName(months[0].month, 'long')} – ${monthName(now.month, 'long')}`)
      + `<dl class="pf-figures">${figures.map(([label, value, note]) => `<div><dt>${label}</dt><dd>${value}</dd><small>${note}</small></div>`).join('')}</dl>`
      + block('Penjualan per bulan', salesChart(months), `<span class="pf-note">Dalam juta rupiah · ${monthName(now.month)} masih berjalan</span>`)
      + `<div class="pf-split">${block('Pesanan terbaru', table([
          ['Nomor', o => `<b>${esc(o.code)}</b>`], ['Pelanggan', o => esc(o.buyer_name)], ['Status', orderDot], ['Total', o => rupiah(o.total), 'is-num'],
          ['', o => `<button type="button" class="pf-button" data-action="rfq-open-order" data-code="${esc(o.code)}">Detail</button>`, 'is-end'],
        ], x.latest_orders || []), '<button type="button" class="pf-link" data-action="admin-tab" data-tab="orders">Semua pesanan</button>')}
        ${block('Perlu ditangani', `<div class="pf-tasks">${tasks.map(([tab, label, count]) => `<button type="button" data-action="admin-tab" data-tab="${tab}"><span>${label}</span><b class="${Number(count) ? '' : 'is-zero'}">${number(count)}</b>${blIcon('arrow', 16)}</button>`).join('')}</div>`)}</div>`;
  };

  ADMIN.orders = d => !d.orders ? loading('Pesanan') : head('Pesanan', `${d.orders.length} pesanan tercatat`) + list('orders', {
    rows: d.orders, hint: 'Cari nomor atau pelanggan', filters: ORDER_STATUS, test: (o, f) => o.status === f,
    text: o => [o.code, o.buyer_name, o.company, o.email].join(' '),
    draw: rows => table([
      ['Nomor', o => `<b>${esc(o.code)}</b>`], ['Pelanggan', o => two(esc(o.buyer_name), esc(o.company || o.email))], ['Tanggal', o => date(o.created_at)],
      ['Status', orderDot], ['Total', o => rupiah(o.total), 'is-num'], ['', detailButton, 'is-end'],
    ], rows, 'Tidak ada pesanan yang cocok'),
  });

  ADMIN.products = d => !d.products ? loading('Produk') : head('Produk', `${d.products.filter(p => p.active).length} produk tayang di katalog`, '<button type="button" class="pf-primary" data-action="product-new">Tambah produk</button>') + list('products', {
    rows: d.products, hint: 'Cari nama atau SKU', filters: [['Cutting Tools', 'Cutting Tools'], ['Tool Holding', 'Tool Holding'], ['Measuring Tools', 'Measuring Tools']], test: (p, f) => p.category === f,
    text: p => p.name + ' ' + p.sku,
    draw: rows => table([
      ['Produk', p => `<span class="pf-item"><img src="${esc(p.image)}" alt="" loading="lazy">${two(esc(p.name), esc(p.sku))}</span>`], ['Kategori', p => esc(p.category)],
      ['Status', p => p.active ? dot('Tayang', 'ok') : dot('Nonaktif', 'off')], ['Stok', p => p.fulfillment === 'indent' ? 'Pre Order' : number(p.stock), 'is-num'], ['Terjual', p => number(p.sold_units), 'is-num'], ['Harga', p => rupiah(p.price), 'is-num'],
      ['', p => `<button type="button" class="pf-button" data-action="product-edit" data-id="${p.id}">Edit</button>`, 'is-end'],
    ], rows, 'Tidak ada produk yang cocok'),
  });

  const MOVE = { payment_confirmed: 'Penjualan', refund_restock: 'Retur refund', stock_opname: 'Stock opname', admin_adjustment: 'Ubah manual', initial_stock: 'Stok awal', supplier_received: 'Dari supplier', supplier_direct_order: 'Untuk pesanan' };
  const stockState = p => p.fulfillment === 'indent' ? dot('Pre Order', 'run') : p.stock <= 0 ? dot('Habis', 'bad') : p.stock <= p.min_stock ? dot('Perlu isi ulang', 'wait') : dot('Aman', 'ok');
  ADMIN.inventory = d => {
    const x = d.inventory;
    if (!x) return loading('Stok');
    return head('Stok', 'Jumlah tersedia setelah pembayaran diterima') + block('Persediaan', list('stock', {
      rows: x.products, hint: 'Cari nama atau SKU', size: 20, text: p => p.name + ' ' + p.sku,
      draw: rows => table([
        ['Produk', p => two(esc(p.name), esc(p.sku))], ['Kondisi', stockState], ['Tersedia', p => number(p.stock), 'is-num'], ['Fisik', p => number(p.physical_stock), 'is-num'], ['Minimum', p => number(p.min_stock), 'is-num'],
      ], rows, 'Tidak ada produk yang cocok'),
    })) + block('Keluar masuk barang', list('moves', {
      rows: x.movements, hint: 'Cari produk atau catatan', size: 10, text: m => [m.product_name, m.notes].join(' '), filters: [['in', 'Masuk'], ['out', 'Keluar']], test: (m, f) => f === 'in' ? m.delta > 0 : m.delta < 0,
      draw: rows => table([
        ['Tanggal', m => date(m.created_at)], ['Produk', m => esc(m.product_name)], ['Jenis', m => MOVE[m.action] || esc(m.action)], ['Catatan', m => `<span class="pf-soft">${esc(m.notes)}</span>`], ['Jumlah', m => (m.delta > 0 ? '+' : '') + number(m.delta), 'is-num'],
      ], rows, 'Tidak ada catatan yang cocok'),
    }));
  };

  const PAY = { submitted: ['Perlu diverifikasi', 'wait'], approved: ['Diterima', 'ok'], rejected: ['Ditolak', 'bad'] };
  const REFUND = { requested: ['Perlu ditangani', 'wait'], approved: ['Selesai', 'ok'], rejected: ['Ditolak', 'bad'] };
  const decide = (act, id) => `<span class="pf-actions"><button type="button" class="pf-button is-strong" data-action="${act}" data-id="${id}" data-decision="approve">${act === 'ops-refund' ? 'Konfirmasi' : 'Terima'}</button><button type="button" class="pf-button" data-action="${act}" data-id="${id}" data-decision="reject">Tolak</button></span>`;
  ADMIN.payments = d => {
    const x = d.payments;
    if (!x) return loading('Pembayaran');
    return head('Pembayaran', 'Pembayaran yang dikirim pelanggan dan pengajuan refund') + block('Pembayaran masuk', list('payments', {
      rows: x.payments, hint: 'Cari nomor atau pelanggan', filters: Object.entries(PAY).map(([k, v]) => [k, v[0]]), test: (p, f) => p.status === f, text: p => [p.code, p.buyer_name, p.reference].join(' '),
      draw: rows => table([
        ['Pesanan', p => two(`<b>${esc(p.code)}</b>`, esc(p.buyer_name))], ['Referensi', p => `<span class="pf-soft">${esc(p.reference || '-')}</span>${p.stored_name ? ` <a class="pf-link" href="/api/admin/payment-file/${p.id}" target="_blank" rel="noopener">Bukti</a>` : ''}`],
        ['Tanggal', p => date(p.submitted_at || p.reviewed_at)], ['Status', p => dot(...(PAY[p.status] || [p.status, 'off']))], ['Nominal', p => rupiah(p.amount), 'is-num'], ['', p => p.status === 'submitted' ? decide('ops-payment', p.id) : '', 'is-end'],
      ], rows, 'Tidak ada pembayaran yang cocok'),
    })) + block('Refund', table([
      ['Pesanan', r => `<b>${esc(r.code)}</b>`], ['Alasan', r => esc(r.reason)], ['Status', r => dot(...(REFUND[r.status] || [r.status, 'off']))], ['Nominal', r => rupiah(r.amount), 'is-num'], ['', r => r.status === 'requested' ? decide('ops-refund', r.id) : '', 'is-end'],
    ], x.refunds || [], 'Belum ada pengajuan refund'));
  };

  const ranked = rows => {
    const max = Math.max(1, ...rows.map(r => Number(r.qty)));
    return `<ol class="pf-rank">${rows.map(r => `<li><span>${esc(r.product_name)}</span><b>${number(r.qty)}</b><i style="width:${r.qty / max * 100}%"></i></li>`).join('')}</ol>`;
  };
  const CASE = { open: ['Baru', 'wait'], review: ['Ditinjau', 'run'], resolved: ['Selesai', 'ok'] };
  const AUDIT = { order_expired: 'Pesanan kedaluwarsa', payment_submit_auto: 'Pembayaran diterima', payment_approved: 'Pembayaran diterima', payment_rejected: 'Pembayaran ditolak', order_status: 'Status pesanan diubah', order_received: 'Pesanan diterima pelanggan', shipment_assigned: 'Resi diisi', shipping_quote: 'Ongkir ditetapkan', settings_changed: 'Pengaturan disimpan', cancel_order: 'Pesanan dibatalkan' };
  ADMIN.reports = d => {
    const x = d.reports, cases = d.complaints?.complaints || [];
    if (!x) return loading('Laporan');
    const csv = (type, label) => `<a class="pf-button" href="/api/admin/reports/export?type=${type}">${label}</a>`;
    return head('Laporan', 'Rekap penjualan, komplain, dan aktivitas admin', `<span class="pf-actions">${csv('orders', 'Unduh pesanan')}${csv('inventory', 'Unduh stok')}${csv('payments', 'Unduh pembayaran')}</span>`)
      + `<dl class="pf-figures is-three"><div><dt>Penjualan terbayar</dt><dd>${rupiah(x.summary.paid_revenue)}</dd></div><div><dt>Jumlah pesanan</dt><dd>${number(x.summary.order_count)}</dd></div><div><dt>Belum dibayar</dt><dd>${number(x.summary.unpaid_count)}</dd></div></dl>`
      + `<div class="pf-split is-even">${block('Penjualan per bulan', table([['Bulan', m => monthName(m.month, 'long')], ['Pesanan', m => number(m.orders), 'is-num'], ['Penjualan', m => rupiah(m.amount), 'is-num']], x.by_month || []))}${block('Produk terlaris', ranked(x.popular || []), '<span class="pf-note">Unit terjual</span>')}</div>`
      + block('Komplain pelanggan', table([
        ['Pesanan', c => two(`<b>${esc(c.code)}</b>`, esc(c.buyer_name))], ['Jenis', c => esc(c.kind)], ['Status', c => dot(...(CASE[c.status] || [c.status, 'off']))], ['', c => `<button type="button" class="pf-button" data-action="ops-complaint" data-id="${Number(c.id)}">${c.status === 'resolved' ? 'Lihat' : 'Tanggapi'}</button>`, 'is-end'],
      ], cases, 'Belum ada komplain'))
      + block('Aktivitas', list('audit', {
        rows: x.audit, size: 8, hint: 'Cari aktivitas', text: a => [AUDIT[a.action], a.action, a.target, a.details].join(' '),
        draw: rows => table([['Tanggal', a => date(a.created_at)], ['Aktivitas', a => AUDIT[a.action] || esc(a.action.replaceAll('_', ' '))], ['Data', a => esc(a.target)], ['Keterangan', a => `<span class="pf-soft">${esc(a.details)}</span>`]], rows),
      }));
  };

  ADMIN.notifications = d => !d.notifications ? loading('Notifikasi') : head('Notifikasi', 'Pemberitahuan yang dikirim ke pelanggan', '<button type="button" class="pf-button" data-action="ops-email-send">Kirim email tertunda</button>') + list('notif', {
    rows: d.notifications.notifications, hint: 'Cari email atau isi', filters: [['queued', 'Belum terkirim'], ['sent', 'Terkirim']], test: (n, f) => n.delivery_status === f, text: n => [n.email, n.subject, n.body].join(' '),
    draw: rows => table([['Tanggal', n => date(n.created_at)], ['Pemberitahuan', n => two(esc(n.subject), esc(n.body))], ['Penerima', n => esc(n.email)], ['Email', n => n.delivery_status === 'sent' ? dot('Terkirim', 'ok') : dot('Belum terkirim', 'off')]], rows, 'Tidak ada notifikasi yang cocok'),
  });

  ADMIN.settings = d => {
    const s = d.store?.settings || {};
    const field = (label, name, value = '', extra = '') => `<label>${label}<input name="${name}" value="${esc(value)}" ${extra}></label>`;
    const area = (label, name, value = '') => `<label class="is-wide">${label}<textarea name="${name}" rows="3">${esc(value)}</textarea></label>`;
    return head('Pengaturan', 'Rekening toko dan akun administrator')
      + block('Rekening dan ketentuan', `<form id="op-admin-settings" class="pf-form">${field('Nama bank', 'bank_name', s.bank_name)}${field('Nomor rekening', 'bank_number', s.bank_number, 'inputmode="numeric"')}${field('Atas nama', 'bank_holder', s.bank_holder)}${area('Petunjuk transfer', 'payment_instructions', s.payment_instructions)}${area('Ketentuan ambil sendiri', 'pickup_info', s.pickup_info)}${area('Ketentuan transaksi', 'terms', s.terms)}<button type="submit" class="pf-primary">Simpan</button></form>`, '<span class="pf-note">Muncul di tagihan pelanggan</span>')
      + block('Kata sandi', `<form id="admin-password-form" class="pf-form">${field('Kata sandi sekarang', 'old_password', '', 'type="password" required autocomplete="current-password"')}${field('Kata sandi baru', 'new_password', '', 'type="password" required minlength="12" autocomplete="new-password"')}<button type="submit" class="pf-primary">Ganti kata sandi</button></form>`, '<span class="pf-note">Minimal 12 karakter</span>');
  };

  const PO = { ordered: ['Dipesan', 'wait'], partial: ['Diterima sebagian', 'run'], received: ['Diterima', 'ok'] };
  ADMIN.suppliers = d => {
    const x = d.suppliers;
    if (!x) return loading('Pre Order');
    const field = (label, name, extra = '') => `<label>${label}<input name="${name}" ${extra}></label>`;
    return head('Pre Order', 'Pemesanan barang ke supplier') + block('Daftar Pre Order', list('po', {
      rows: x.pos, size: 10, hint: 'Cari supplier atau barang', filters: Object.entries(PO).filter(([k]) => x.pos.some(p => p.status === k)).map(([k, v]) => [k, v[0]]), test: (p, f) => p.status === f, text: p => [p.code, p.supplier_name, p.item_name].join(' '),
      draw: rows => table([
        ['Nomor', p => `<b>${esc(p.code)}</b>`], ['Barang', p => two(esc(p.item_name), esc(p.supplier_name))], ['Status', p => dot(...(PO[p.status] || [p.status, 'off']))], ['Jumlah', p => number(p.quantity), 'is-num'], ['Diterima', p => number(p.received_quantity), 'is-num'],
        ['', p => p.received_quantity < p.quantity ? `<button type="button" class="pf-button" data-action="ops-receive" data-id="${p.id}">Terima barang</button>` : '', 'is-end'],
      ], rows, 'Tidak ada Pre Order yang cocok'),
    })) + block('Buat Pre Order', `<form id="op-admin-po" class="pf-form">${field('Nama supplier', 'supplier', 'required')}${field('Email supplier', 'supplier_email', 'type="email"')}${field('Nama barang', 'item_name', 'required')}<label>Masuk ke stok produk<select name="product_id"><option value="">Barang khusus, tanpa SKU</option>${S.products.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>${field('Jumlah', 'quantity', 'type="number" value="1" min="1" required')}${field('Harga beli per unit', 'unit_cost', 'type="number" value="0" min="0"')}${field('Estimasi tiba', 'expected_at', 'type="date"')}${field('ID pesanan pelanggan', 'order_id', 'type="number" placeholder="Jika ada"')}<button type="submit" class="pf-primary">Simpan Pre Order</button></form>`);
  };

  const contentBefore = adminContent;
  const ORDER_TABS = [['orders', 'Pesanan'], ['suppliers', 'Pre Order'], ['rfqs', 'RFQ / Custom']];
  adminContent = function(){
    const page = ADMIN[S.adminTab];
    if (!page) return contentBefore();
    const content = `<div class="pf-view">${page(S.adminData)}</div>`;
    if (!['orders', 'suppliers'].includes(S.adminTab)) return content;
    return `<div class="bf-orders-workspace"><nav class="bf-orders-tabs" aria-label="Jenis pesanan" role="tablist">${ORDER_TABS.map(([tab, label]) => `<button type="button" role="tab" class="bf-orders-tab ${tab === S.adminTab ? 'active' : ''}" data-action="admin-tab" data-tab="${tab}" aria-selected="${tab === S.adminTab}">${label}</button>`).join('')}</nav><section class="bf-orders-content">${content}</section></div>`;
  };

  /* ---------- Pelanggan ---------- */
  const overdue = o => !o.payment_deadline || Date.now() >= new Date(o.payment_deadline.replace(' ', 'T') + 'Z').getTime();
  const payable = o => o.status === 'pending' && ['unpaid', 'rejected'].includes(o.payment_status) && !overdue(o);
  const orderButton = (o, act, label, strong) => `<button type="button" class="pf-button ${strong ? 'is-strong' : ''}" data-action="${act}" data-code="${esc(o.code)}" data-email="${esc(o.email)}">${label}</button>`;
  const orderRow = o => {
    const first = o.items?.[0], more = (o.items?.length || 0) - 1, custom = !first?.image;
    return `<article class="pf-order"><span class="pf-thumb">${custom ? blIcon('file', 24) : `<img src="${esc(first.image)}" alt="" loading="lazy">`}</span>
      <div class="pf-order-main"><b>${esc(first?.product_name || 'Pesanan')}</b><small>${esc(o.code)} · ${date(o.created_at)}${more > 0 ? ` · ${more} produk lain` : ''}</small></div>
      ${orderDot(o)}<strong>${rupiah(o.total)}</strong>
      <span class="pf-actions">${o.status === 'shipped' ? orderButton(o, 'pv-confirm-received', 'Sudah diterima', true) : ''}${payable(o) ? orderButton(o, 'pv-open-order', 'Bayar', true) : orderButton(o, 'pv-open-order', 'Detail')}</span></article>`;
  };
  const orderRows = (rows, empty) => rows.length ? `<div class="pf-orders">${rows.map(orderRow).join('')}</div>` : `<p class="pf-empty">${empty}</p>`;

  const ACCOUNT = {};
  ACCOUNT.orders = ({ orders }) => {
    const running = orders.filter(o => ['confirmed', 'processing', 'shipped'].includes(o.status)).length;
    return head('Pesanan saya') + `<dl class="pf-figures is-three"><div><dt>Sedang berjalan</dt><dd>${running}</dd></div><div><dt>Menunggu pembayaran</dt><dd>${orders.filter(payable).length}</dd></div><div><dt>Selesai</dt><dd>${orders.filter(o => o.status === 'completed').length}</dd></div></dl>` + list('my-orders', {
      rows: orders, size: 8, hint: 'Cari pesanan', filters: [['pending', 'Belum bayar'], ['run', 'Diproses'], ['shipped', 'Dikirim'], ['completed', 'Selesai'], ['cancelled', 'Dibatalkan']],
      test: (o, f) => f === 'run' ? ['confirmed', 'processing'].includes(o.status) : o.status === f, text: o => [o.code, ...(o.items || []).map(i => i.product_name)].join(' '), draw: rows => orderRows(rows, 'Tidak ada pesanan di bagian ini'),
    });
  };
  ACCOUNT.payments = ({ orders }) => {
    const due = orders.filter(payable), paid = orders.filter(o => o.payment_status === 'paid');
    return head('Pembayaran') + block('Perlu dibayar', orderRows(due, 'Tidak ada tagihan yang perlu dibayar'))
      + block('Sudah dibayar', list('my-paid', { rows: paid, size: 8, hint: 'Cari pembayaran', text: o => o.code, draw: rows => table([['Pesanan', o => `<b>${esc(o.code)}</b>`], ['Dibayar', o => date(o.paid_at)], ['Total', o => rupiah(o.total), 'is-num'], ['', o => `<a class="pf-button" href="/api/invoice?${esc(new URLSearchParams({ code: o.code, email: o.email }).toString())}" target="_blank" rel="noopener">Tagihan</a>`, 'is-end']], rows, 'Belum ada pembayaran') }));
  };
  const isRegrind = r => String(r.service_type || '').toLowerCase() === 'regrinding';
  const rfqDot = r => { const m = bfRFQMeta(r); return dot(m.label, r.status === 'rejected' ? 'bad' : r.status === 'accepted' ? 'ok' : m.kind === 'customer' ? 'wait' : 'run'); };
  ACCOUNT.custom = ({ rfqs }) => head('Permintaan custom', '', '<a class="pf-primary" href="/custom" data-route>Ajukan baru</a>') + list('my-rfq', {
    rows: rfqs, size: 10, hint: 'Cari permintaan', filters: [['custom', 'Custom'], ['regrinding', 'Regrinding']], test: (r, f) => isRegrind(r) === (f === 'regrinding'), text: r => r.code + ' ' + r.title,
    draw: rows => table([['Permintaan', r => two(`<b>${esc(r.title)}</b>`, esc(r.code))], ['Jenis', r => isRegrind(r) ? 'Regrinding' : 'Custom'], ['Tanggal', r => date(r.created_at)], ['Status', rfqDot], ['', r => `<a class="pf-button" href="/track?type=rfq&code=${encodeURIComponent(r.code)}" data-route>Detail</a>`, 'is-end']], rows, 'Belum ada permintaan'),
  });
  ACCOUNT.regrinding = ACCOUNT.custom;
  ACCOUNT.addresses = () => {
    const p = S.customerProfile || {}, done = !!(String(p.phone || '').trim() && String(p.default_address || '').trim());
    const field = (label, name, value, extra = '') => `<label>${label}<input name="${name}" value="${esc(value || '')}" ${extra}></label>`;
    return head('Alamat dan profil', 'Dipakai otomatis saat checkout', done ? dot('Lengkap', 'ok') : dot('Belum lengkap', 'wait')) + `<form id="bl-profile-form">`
      + block('Kontak', `<div class="pf-form">${field('Nama lengkap', 'name', S.me.name, 'required maxlength="120" autocomplete="name"')}${field('Nomor telepon', 'phone', p.phone, 'required maxlength="35" inputmode="tel" placeholder="08xxxxxxxxxx" autocomplete="tel"')}${field('Perusahaan', 'company', p.company, 'maxlength="160" autocomplete="organization"')}</div>`)
      + block('Alamat pengiriman', `<div class="pf-form"><label class="is-wide">Alamat lengkap<textarea name="default_address" rows="3" maxlength="600" required placeholder="Jalan, kecamatan, kota, provinsi, kode pos">${esc(p.default_address || '')}</textarea></label></div>`)
      + block('Rekening', `<div class="pf-form">${field('Nama bank', 'bank_name', p.bank_name, 'maxlength="120"')}${field('Nomor rekening', 'bank_account_number', p.bank_account_number, 'maxlength="80" inputmode="numeric"')}${field('Atas nama', 'bank_account_name', p.bank_account_name, 'maxlength="160"')}</div>`, '<span class="pf-note">Opsional, untuk refund</span>')
      + '<button type="submit" class="pf-primary">Simpan profil</button></form>';
  };
  ACCOUNT.notifications = () => {
    const rows = S.customerNotifications || [];
    return head('Notifikasi') + (rows.length ? `<div class="pf-news">${rows.map(n => {
      const type = String(n.ref_code || '').startsWith('RFQ') ? 'rfq' : 'order', inner = `<b>${esc(n.subject)}</b><time>${date(n.created_at)}</time><p>${esc(n.body)}</p>`;
      return n.ref_code ? `<a href="/track?type=${type}&code=${encodeURIComponent(n.ref_code)}" data-route>${inner}</a>` : `<div>${inner}</div>`;
    }).join('')}</div>` : '<p class="pf-empty">Belum ada notifikasi</p>');
  };
  ACCOUNT.settings = () => head('Pengaturan akun') + block('Nama dan email', `<form id="bl-account-name" class="pf-form"><label>Nama lengkap<input name="name" value="${esc(S.me.name)}" required maxlength="120"></label><label>Email<input value="${esc(S.me.email)}" readonly></label><button type="submit" class="pf-primary">Simpan</button></form>`)
    + (S.accountHasPassword ? block('Kata sandi', '<form id="bl-account-password" class="pf-form"><label>Kata sandi sekarang<input type="password" name="old_password" autocomplete="current-password" required></label><label>Kata sandi baru<input type="password" name="new_password" minlength="10" autocomplete="new-password" required></label><button type="submit" class="pf-primary">Ganti kata sandi</button></form>', '<span class="pf-note">Minimal 10 karakter</span>') : '');

  const accountBefore = account;
  account = function(){
    const html = accountBefore();
    if (S.me?.role !== 'customer') return html;
    const query = new URLSearchParams(location.search), page = ACCOUNT[query.get('tab') || (query.get('new') === '1' ? 'addresses' : 'orders')];
    const open = '<section class="bl-account-main">', start = html.indexOf(open), end = html.lastIndexOf('</section></div></div></main>');
    if (!page || start < 0 || end < 0) return html;
    const byNew = (a, b) => b.id - a.id, data = S.accountData;
    const body = data ? page({ orders: [...(data.orders || [])].sort(byNew), rfqs: [...(data.rfqs || [])].sort(byNew) }) : '<p class="pf-empty">Memuat data</p>';
    return html.slice(0, start + open.length) + `<div class="pf-view">${body}</div>` + html.slice(end);
  };
})();
