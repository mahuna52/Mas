/* assets/cart.js */
(() => {
  const CART_KEY = 'importexport_cart';
  // Use the fixed WhatsApp message link provided by the owner
  const USE_CUSTOM_WHATSAPP_LINK = true;
  const CUSTOM_WHATSAPP_LINK = 'https://wa.me/message/EH6KJPLIXJTOJ1';

  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); }
    catch (e) { console.error('Panier: erreur parse', e); return []; }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    dispatchCartUpdated();
  }

  function dispatchCartUpdated() {
    window.dispatchEvent(new CustomEvent('cart:updated', { detail: getCart() }));
  }

  function addToCart(item) {
    const cart = getCart();
    const found = cart.find(i => i.id === item.id);
    if (found) { found.qty = (found.qty || 1) + (item.qty || 1); }
    else { cart.push({ ...item, qty: item.qty || 1 }); }
    saveCart(cart);
  }

  function setQuantity(id, qty) {
    const cart = getCart(); const it = cart.find(i => i.id === id); if (!it) return;
    it.qty = Number(qty) || 0; if (it.qty <= 0) { const idx = cart.findIndex(i => i.id === id); cart.splice(idx,1); }
    saveCart(cart);
  }

  function changeQuantity(id, delta) {
    const cart = getCart(); const it = cart.find(i => i.id === id); if (!it) return;
    it.qty = Math.max(0, (Number(it.qty) || 0) + Number(delta)); if (it.qty <= 0) { const idx = cart.findIndex(i => i.id === id); cart.splice(idx,1); }
    saveCart(cart);
  }

  function removeItem(id) { const cart = getCart().filter(i => i.id !== id); saveCart(cart); }
  function clearCart() { localStorage.removeItem(CART_KEY); dispatchCartUpdated(); }

  function buildWhatsAppMessageLines() {
    const cart = getCart(); if (!cart.length) return null;
    const lines = ['Bonjour, je souhaite acheter :'];
    cart.forEach(i => { const price = typeof i.price === 'number' ? i.price : parseFloat(i.price || 0); lines.push(`${i.title} x${i.qty} - €${(price * i.qty).toFixed(2)}`); });
    const total = cart.reduce((s,i)=>s+(Number(i.price)||0)*i.qty,0);
    lines.push(`Total: €${total.toFixed(2)}`);
    lines.push(''); lines.push('Merci.');
    return lines;
  }

  function buildWhatsAppURL() {
    if (USE_CUSTOM_WHATSAPP_LINK) return CUSTOM_WHATSAPP_LINK;
    const lines = buildWhatsAppMessageLines(); if (!lines) return null; const text = encodeURIComponent(lines.join('\n'));
    return `https://wa.me/?text=${text}`;
  }

  function checkout() { const url = buildWhatsAppURL(); if (!url) { alert('Votre panier est vide.'); return; } window.open(url, '_blank'); }

  function renderCart(container) {
    if (!container) return; const cart = getCart(); container.innerHTML = '';
    const list = document.createElement('div'); list.className = 'cart-items';
    if (!cart.length) { list.innerHTML = '<div class="cart-empty">Votre panier est vide</div>'; }
    else {
      cart.forEach(item => {
        const row = document.createElement('div'); row.className = 'cart-item'; row.dataset.id = item.id;
        row.innerHTML = `
          <div class="cart-item-left">
            <div class="cart-item-title">${escapeHtml(item.title)}</div>
            <div class="cart-item-price">€${Number(item.price).toFixed(2)}</div>
          </div>
          <div class="cart-item-right">
            <div class="cart-item-qty">
              <button class="qty-decrease" data-id="${item.id}">−</button>
              <input type="number" min="1" value="${item.qty}" class="qty-input" data-id="${item.id}">
              <button class="qty-increase" data-id="${item.id}">+</button>
            </div>
            <button class="cart-remove" data-id="${item.id}">Supprimer</button>
          </div>`;
        list.appendChild(row);
      });
    }
    container.appendChild(list);
    const footer = document.createElement('div'); footer.className = 'cart-footer';
    const total = cart.reduce((s,i)=>s+(Number(i.price)||0)*i.qty,0);
    footer.innerHTML = `
      <div class="cart-total">Total: €${total.toFixed(2)}</div>
      <div class="cart-actions">
        <button class="cart-clear">Vider le panier</button>
        <button class="cart-checkout primary">Commander via WhatsApp</button>
      </div>`;
    container.appendChild(footer);
  }

  function escapeHtml(s){ if(!s) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  document.addEventListener('click',(e)=>{
    const addBtn = e.target.closest('.add-to-cart'); if (addBtn) { e.preventDefault(); const id = addBtn.dataset.id; const title = addBtn.dataset.title || addBtn.dataset.name || 'Article'; const price = parseFloat(addBtn.dataset.price||0); const qty = parseInt(addBtn.dataset.qty||1,10)||1; addToCart({id,title,price,qty}); addBtn.classList.add('added'); setTimeout(()=>addBtn.classList.remove('added'),600); return; }
    const decrease = e.target.closest('.qty-decrease'); if (decrease) { changeQuantity(decrease.dataset.id,-1); return; }
    const increase = e.target.closest('.qty-increase'); if (increase) { changeQuantity(increase.dataset.id,+1); return; }
    const remove = e.target.closest('.cart-remove'); if (remove) { removeItem(remove.dataset.id); return; }
    const clear = e.target.closest('.cart-clear'); if (clear) { if (confirm('Vider le panier ?')) clearCart(); return; }
    const checkoutBtn = e.target.closest('.cart-checkout'); if (checkoutBtn) { checkout(); return; }
  });

  document.addEventListener('change',(e)=>{ if (e.target.matches('.qty-input')) { const id = e.target.dataset.id; const v = parseInt(e.target.value||0,10); setQuantity(id,v); } });

  function bindCartRenderer(containerSelector){ const container = typeof containerSelector === 'string'? document.querySelector(containerSelector): containerSelector; if(!container) return; const render = ()=>renderCart(container); window.addEventListener('cart:updated', render); document.addEventListener('DOMContentLoaded', render); render(); return ()=>window.removeEventListener('cart:updated', render); }

  window.IEGACart = { addToCart, getCart, setQuantity, changeQuantity, removeItem, clearCart, checkout, bindCartRenderer };

  document.addEventListener('DOMContentLoaded', ()=>{ const panel = document.getElementById('cart-panel'); if (panel) bindCartRenderer(panel); const badge = document.getElementById('cart-badge'); if (badge) { const update = ()=>{ const cart = getCart(); const count = cart.reduce((s,i)=>s+ (i.qty||0),0); badge.textContent = count; }; window.addEventListener('cart:updated', update); update(); }
  });
})();
