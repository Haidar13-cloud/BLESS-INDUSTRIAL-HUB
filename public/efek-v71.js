'use strict';
/* BLESS v7.1 - dampak tombol dan transisi halaman. Tampilan tidak diubah di sini. */
(function(){
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const isAuth = path => path === '/login' || path === '/register';
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const enter = (el, y = 10) => {
    if (!el || calm.matches) return;
    const shift = y ? [{ transform: `translateY(${y}px)` }, { transform: 'none' }] : [{}, {}];
    el.animate([{ opacity: 0, ...shift[0] }, { opacity: 1, ...shift[1] }], { duration: 340, easing: 'cubic-bezier(.22,.7,.25,1)' });
  };

  /* ---------- Dampak tombol ---------- */
  async function refreshProducts(){
    S.products = (await api('/api/products')).products;
    render();
  }
  async function refreshAccount(){
    const [orders, pref] = await Promise.all([api('/api/my/orders'), api('/api/my/profile')]);
    if (location.pathname !== '/account' || S.me?.role !== 'customer') return;
    if (same(orders, S.accountData) && same(pref.notifications, S.customerNotifications)) return;
    S.accountData = orders;
    S.customerNotifications = pref.notifications;
    render();
  }

  const clickBefore = handleClick;
  handleClick = async function(event){
    const button = event.target.closest('[data-action]');
    const action = button?.dataset.action;
    if (action === 'add') {
      const id = Number(button.dataset.id), before = Number(S.cart[id] || 0);
      const amount = button.dataset.detail ? Number($('#detail-qty')?.textContent || 1) : 1;
      setCart(id, before + amount);
      if (Number(S.cart[id] || 0) > before) {
        if (Number(S.cart[id]) === before + amount) toast('Produk ditambahkan ke keranjang.');
        const badge = $('.bl-cart-count');
        if (badge && !calm.matches) badge.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
      }
      return;
    }
    // Nomor pada alamat halaman tidak boleh menimpa tab yang dipilih.
    if (action === 'track-tab' && location.search) history.replaceState({}, '', '/track');
    // Dari halaman berhasil, "Cek Status" langsung membuka pesanan tersebut.
    const link = event.target.closest('a[data-route][href="/track"]');
    if (link && location.pathname === '/result' && S.success) {
      event.preventDefault();
      const type = S.success.type === 'rfq' ? 'rfq' : 'order', { code, email } = S.success;
      S.trackType = type;
      S.trackParams = { type, code, email };
      S.track = await api('/api/track?' + new URLSearchParams(S.trackParams));
      return go('/track');
    }
    await clickBefore(event);
    if (action === 'pv-mark-paid') await refreshProducts();
  };
  document.addEventListener('submit', event => {
    if (event.target.id === 'track-form' && location.search) history.replaceState({}, '', '/track');
  }, true);

  const closeModal = () => { S.modal = null; render(); };
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && S.modal) closeModal(); });
  document.addEventListener('click', event => {
    if (event.target.id === 'modal' && !event.target.querySelector('form')) closeModal();
  });

  /* ---------- Banner: geser dengan mouse atau jari ---------- */
  let dragFrom = null;
  document.addEventListener('pointerdown', event => {
    dragFrom = event.target.closest('.bl-hero') && !event.target.closest('button') ? event.clientX : null;
  });
  document.addEventListener('pointerup', event => {
    if (dragFrom === null) return;
    const moved = event.clientX - dragFrom;
    dragFrom = null;
    if (Math.abs(moved) < 45) return;
    const dir = moved < 0 ? 1 : -1;
    BLS.hero = (BLS.hero + (moved < 0 ? 1 : 2)) % 3;
    BLS.heroTouched = Date.now();
    blApplyHero(dir);
  });
  document.addEventListener('pointercancel', () => { dragFrom = null; });
  document.addEventListener('dragstart', event => { if (event.target.closest('.bl-hero')) event.preventDefault(); });

  /* ---------- Transisi ---------- */
  const goBefore = go;
  go = function(to){
    const result = goBefore(to);
    scrollTo({ top: 0, left: 0, behavior: 'instant' });
    return result;
  };

  // Salinan layar sebelumnya memudar perlahan saat masuk atau keluar dari halaman login.
  function ghostOf(app, offset){
    const ghost = document.createElement('div'), copy = app.cloneNode(true);
    ghost.className = 'fx-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    copy.removeAttribute('id');
    copy.style.transform = `translateY(${-offset}px)`;
    ghost.append(copy);
    return ghost;
  }

  let lastPlace = null, hadModal = false, hadDelivery = false;
  const renderBefore = render;
  render = function(...args){
    const app = $('#app'), wasAuth = document.body.classList.contains('bl-auth-view');
    const ready = document.documentElement.classList.contains('fx-ready');
    const crossing = ready && !calm.matches && isAuth(location.pathname) !== wasAuth;
    const ghost = crossing ? ghostOf(app, scrollY) : null;
    const result = renderBefore(...args);
    if (!S.authReady) return result;
    document.documentElement.classList.add('fx-ready');

    const path = location.pathname, place = path + (path === '/account' ? location.search : '');
    const nowAuth = document.body.classList.contains('bl-auth-view');
    const moved = lastPlace !== null && place !== lastPlace;
    const accountTab = moved && path === '/account' && lastPlace.startsWith('/account');
    const entered = place !== lastPlace;
    lastPlace = place;

    if (ghost && nowAuth !== wasAuth) {
      document.body.append(ghost);
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-in-out' }).onfinish = () => ghost.remove();
      setTimeout(() => ghost.remove(), 700);
      if (nowAuth) enter($('.bl-auth-card'), 14); else enter($('main'), path === '/checkout' ? 0 : 14);
    } else if (moved && nowAuth) enter($('.bl-auth-card'));
    else if (accountTab) enter($('.bl-account-main'), 6);
    else if (moved) enter($('main'), path === '/checkout' ? 0 : 10);

    const modal = $('#modal'), delivery = $('.bl-delivery-backdrop');
    if (modal && !hadModal) { enter(modal, 0); enter(modal.firstElementChild, 16); }
    if (delivery && !hadDelivery) enter(delivery.firstElementChild, 16);
    hadModal = !!modal;
    hadDelivery = !!delivery;

    // Data selalu terbaru setiap kali halaman dibuka.
    if (entered && path === '/admin' && S.me?.role === 'admin') queueMicrotask(() => loadAdmin(S.adminTab));
    if (entered && path === '/account' && S.me?.role === 'customer') refreshAccount().catch(() => {});
    return result;
  };
  // Isi menu admin dan hasil filter produk muncul halus, sidebar dan header tetap diam.
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-action="admin-tab"], [data-bl="category"]');
    if (target) queueMicrotask(() => enter($(target.dataset.bl ? '.bl-product-grid' : '.bf-admin-main'), 6));
  }, true);

  // Jangan biarkan halaman tersembunyi bila data gagal dimuat.
  setTimeout(() => document.documentElement.classList.add('fx-ready'), 1500);
  if (S.authReady) render();
})();
