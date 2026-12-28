'use strict';
/* BLESS v6.5 - sidebar scroll and checkout continuity; header scroll belongs to CSS by page. */
(function(){
  const previousGo = go;
  go = function(to){
    // Confirm the shipping address at the beginning of every new checkout flow.
    let pathname = '';
    try { pathname = new URL(String(to), location.origin).pathname; } catch {}
    if(pathname !== '/checkout') S.pvDeliveryConfirmed = false;
    return previousGo(to);
  };

  // Account tabs are re-rendered by the SPA; retain their independent sidebar
  // scroll offset without scrolling the selected item into view.
  const previousRender = render;
  render = function(...args){
    const oldSidebar = document.querySelector('.bl-account-sidebar');
    const offset = oldSidebar ? {top:oldSidebar.scrollTop,left:oldSidebar.scrollLeft} : null;
    const result = previousRender(...args);
    const newSidebar = document.querySelector('.bl-account-sidebar');
    if(newSidebar && offset){
      newSidebar.scrollTop = offset.top;
      newSidebar.scrollLeft = offset.left;
    }
    return result;
  };
})();
