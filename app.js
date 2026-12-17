/* ============================================================
   LEGO® Sets — version 1.0 beta demo store

   The store does five things:
   1. Browse and search the catalog.
   2. Open a product page.
   3. Add sets to a cart and change quantities.
   4. Fill in a demo checkout and place an order.
   5. Show an order confirmation.

   The hash in the address bar chooses the page:
   #/shop, #/product/ID, #/cart, #/checkout, #/order
   ============================================================ */

const products = window.PRODUCTS;
const app = document.querySelector('#app');

const themes = [...new Set(products.map((product) => product.theme))];

const TAX_RATE = 0.08;
const FREE_SHIPPING = 75;
const SHIPPING_FEE = 4.99;
const MAX_PER_SET = 10;

const CART_KEY = 'lego-cart';
const LAST_ORDER_KEY = 'lego-last-order';

let cart = loadArray(CART_KEY).filter((item) => findProduct(item.id));
let lastOrder = loadObject(LAST_ORDER_KEY);

let search = '';
let theme = 'all';

/* ------------------------- storage ------------------------- */

function loadArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : [];
  } catch (error) {
    return [];
  }
}

function loadObject(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

/* ------------------------- helpers ------------------------- */

function findProduct(id) {
  return products.find((product) => product.id === id);
}

function money(value) {
  return '$' + value.toFixed(2);
}

function round(value) {
  return Math.round(value * 100) / 100;
}

function numberText(value) {
  return value.toLocaleString('en-US');
}

// SECURITY: user text is escaped before it is added to the page.
// This stops someone from typing HTML or a script tag into the form.
function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function starsHTML(rating) {
  const percent = (rating / 5) * 100;
  return `<span class="stars" style="--w:${percent}%" role="img" aria-label="Rated ${rating} out of 5"><span class="stars-fill"></span></span>`;
}

function discount(product) {
  if (!product.list) return 0;
  return Math.round((1 - product.price / product.list) * 100);
}

function badgeHTML(product) {
  if (product.stock === 0) return '<span class="badge badge-out">Sold out</span>';
  if (product.badge === 'Sale') return `<span class="badge badge-sale">-${discount(product)}%</span>`;
  if (product.badge === 'New') return '<span class="badge badge-new">New</span>';
  if (product.badge) return `<span class="badge badge-best">${product.badge}</span>`;
  return '';
}

function stockText(product) {
  if (product.stock === 0) return 'Sold out';
  if (product.stock <= 5) return `Only ${product.stock} left in stock`;
  return 'In stock';
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function formatArrival(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.innerHTML = `<span class="toast-check">✓</span><span>${message}</span>`;
  toast.classList.add('show');

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 4000);
}

function emptyState(title, message, action) {
  return `
    <div class="empty-state">
      <svg class="empty-art" viewBox="0 0 92 70" aria-hidden="true">
        <rect x="6" y="34" width="36" height="20" rx="3" fill="currentColor"></rect>
        <rect x="12" y="27" width="9" height="8" rx="2" fill="currentColor"></rect>
        <rect x="27" y="27" width="9" height="8" rx="2" fill="currentColor"></rect>
        <rect x="40" y="40" width="44" height="22" rx="3" fill="currentColor"></rect>
        <rect x="47" y="33" width="10" height="8" rx="2" fill="currentColor"></rect>
        <rect x="64" y="33" width="10" height="8" rx="2" fill="currentColor"></rect>
      </svg>
      <h3>${title}</h3>
      <p>${message}</p>
      ${action}
    </div>`;
}

/* ------------------------- cart ------------------------- */

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function cartItems() {
  return cart
    .map((item) => ({
      id: item.id,
      qty: item.qty,
      product: findProduct(item.id)
    }))
    .filter((item) => item.product);
}

function cartTotals() {
  const items = cartItems();
  const count = items.reduce((total, item) => total + item.qty, 0);
  const subtotal = round(
    items.reduce((total, item) => total + item.product.price * item.qty, 0)
  );
  const shipping = items.length === 0 || subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
  const tax = round(subtotal * TAX_RATE);

  return {
    items,
    count,
    subtotal,
    shipping,
    tax,
    total: round(subtotal + shipping + tax)
  };
}

function addToCart(id, quantity = 1) {
  const product = findProduct(id);
  if (!product || product.stock === 0) return;

  const item = cart.find((entry) => entry.id === id);
  const max = Math.min(product.stock, MAX_PER_SET);
  const current = item ? item.qty : 0;
  const wanted = current + Math.max(1, quantity);
  const newQuantity = Math.min(wanted, max);

  if (item) item.qty = newQuantity;
  else cart.push({ id, qty: newQuantity });

  saveCart();
  updateHeader(true);

  if (wanted > max) {
    showToast(`The demo limit is ${max} per set.`);
  } else {
    showToast(`${product.name} added to cart. <a href="#/cart">View cart</a>`);
  }
}

function changeQuantity(id, difference) {
  const item = cart.find((entry) => entry.id === id);
  const product = findProduct(id);
  if (!item || !product) return;

  const max = Math.min(product.stock, MAX_PER_SET);
  const newQuantity = Math.min(max, item.qty + difference);
  if (newQuantity < 1) return;

  item.qty = newQuantity;
  saveCart();
  renderCartPage();
}

function removeFromCart(id) {
  cart = cart.filter((item) => item.id !== id);
  saveCart();
  renderCartPage();
  showToast('Set removed from cart.');
}

/* ------------------------- catalog ------------------------- */

function visibleProducts() {
  const term = search.trim().toLowerCase();

  return products.filter((product) => {
    const text = `${product.name} ${product.theme} ${product.blurb}`.toLowerCase();
    const matchesSearch = !term || text.includes(term);
    const matchesTheme = theme === 'all' || product.theme === theme;
    return matchesSearch && matchesTheme;
  });
}

function productCard(product) {
  return `
    <article class="card">
      <a class="card-media" href="#/product/${product.id}" aria-label="View ${product.name}">
        ${badgeHTML(product)}
        <img src="${product.image}" alt="${product.name} building set" loading="lazy" width="1024" height="1024">
      </a>
      <div class="card-body">
        <p class="card-theme">${product.theme}</p>
        <h3 class="card-title"><a href="#/product/${product.id}">${product.name}</a></h3>
        <div class="rating-row">
          ${starsHTML(product.rating)}
          <span class="rating-num">${product.rating.toFixed(1)}</span>
          <span class="review-count">(${numberText(product.reviews)})</span>
        </div>
        <p class="card-meta">${numberText(product.pieces)} pieces · Ages ${product.ages}</p>
        <div class="price-row">
          <span class="price">${money(product.price)}</span>
          ${product.list ? `<s class="was">${money(product.list)}</s>` : ''}
        </div>
        <p class="ship-note">${product.stock === 0 ? 'Out of stock' : 'Free shipping'}</p>
        <button class="btn btn-primary card-add add-button" type="button" data-id="${product.id}"
          ${product.stock === 0 ? 'disabled' : ''}>
          ${product.stock === 0 ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
    </article>`;
}

function heroHTML() {
  return `
    <section class="hero">
      <img class="hero-img" src="assets/lego-bricks.jpg" alt="A close-up pile of colorful LEGO bricks" width="1600" height="1071">
      <div class="hero-content">
        <p class="eyebrow">LEGO® Sets · Store beta</p>
        <h1>Build something big.</h1>
        <p class="hero-sub">Eight sets, from a 276-piece patrol boat to a 1,677-piece Ferrari. Free shipping over $75, and a checkout that takes about a minute.</p>
        <button type="button" class="btn btn-primary btn-lg" id="shop-all">Shop all sets</button>
      </div>
    </section>`;
}

function renderCatalogPage() {
  document.title = 'LEGO® Sets — Demo Store';

  const list = visibleProducts();
  const showHero = !search && theme === 'all';

  app.innerHTML = `
    <div class="wrap">
      ${showHero ? heroHTML() : ''}

      <section class="catalog">
        <div class="catalog-toolbar">
          <div>
            <h2>All sets</h2>
            <p class="result-count">Showing ${list.length} of ${products.length} sets</p>
          </div>
          <label class="sort">Theme
            <select id="theme-select">
              <option value="all" ${theme === 'all' ? 'selected' : ''}>All themes</option>
              ${themes.map((name) => `
                <option value="${name}" ${theme === name ? 'selected' : ''}>${name}</option>
              `).join('')}
            </select>
          </label>
        </div>

        <div class="product-grid">
          ${list.length
            ? list.map(productCard).join('')
            : emptyState(
                'No sets match that search',
                'Try another word, or choose a different theme.',
                '<button type="button" class="btn btn-primary" id="clear-filters">Clear search</button>'
              )}
        </div>
      </section>
    </div>`;

  wireCatalogPage();
  updateHeader();
}

function wireCatalogPage() {
  document.querySelectorAll('.add-button').forEach((button) => {
    button.addEventListener('click', () => addToCart(button.dataset.id));
  });

  document.querySelector('#theme-select').addEventListener('change', (event) => {
    theme = event.target.value;
    renderCatalogPage();
  });

  const clear = document.querySelector('#clear-filters');
  if (clear) {
    clear.addEventListener('click', () => {
      search = '';
      theme = 'all';
      renderCatalogPage();
    });
  }

  const shopAll = document.querySelector('#shop-all');
  if (shopAll) {
    shopAll.addEventListener('click', () => {
      document.querySelector('.catalog').scrollIntoView({ behavior: 'smooth' });
    });
  }
}

/* ------------------------- product page ------------------------- */

function renderProductPage(id) {
  const product = findProduct(id);
  if (!product) {
    renderNotFound();
    return;
  }

  document.title = `${product.name} · LEGO® Sets`;

  const max = Math.min(product.stock, MAX_PER_SET);
  const stockClass = product.stock <= 5 ? 'low' : '';

  app.innerHTML = `
    <div class="wrap page">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="#/shop">Home</a><span class="sep">/</span>
        <a href="#/shop">Shop</a><span class="sep">/</span>
        <span class="current">${product.name}</span>
      </nav>

      <div class="pdp">
        <div class="pdp-media">
          ${badgeHTML(product)}
          <img src="${product.image}" alt="${product.name} building set" width="1024" height="1024">
        </div>

        <div class="pdp-info">
          <p class="pdp-theme">${product.theme} · Set ${product.itemNo}</p>
          <h1>${product.name}</h1>

          <div class="pdp-rating">
            ${starsHTML(product.rating)}
            <span class="rating-num">${product.rating.toFixed(1)}</span>
            <span class="review-count">${numberText(product.reviews)} ratings</span>
          </div>

          <div class="pdp-price">
            <span class="price-lg">${money(product.price)}</span>
            ${product.list ? `<s class="was">${money(product.list)}</s>` : ''}
            ${discount(product)
              ? `<span class="save-pill">Save ${money(round(product.list - product.price))} (${discount(product)}%)</span>`
              : ''}
          </div>
          <p class="tax-note">Tax added at checkout. Price in USD.</p>

          <p class="stock-line ${stockClass}">${stockText(product)} · Ships in 1–2 business days</p>

          <p class="pdp-blurb">${product.blurb}</p>

          ${product.stock > 0
            ? `<div class="buy-box">
                <div class="qty">
                  <button type="button" id="minus-qty" aria-label="Decrease quantity">&minus;</button>
                  <input id="pdp-qty" type="number" value="1" min="1" max="${max}" inputmode="numeric" aria-label="Quantity">
                  <button type="button" id="plus-qty" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="btn btn-primary btn-lg" id="add-to-cart">Add to cart</button>
              </div>`
            : `<div class="buy-box"><button type="button" class="btn btn-primary btn-lg" disabled>Sold out</button></div>`}

          <ul class="pdp-perks">
            <li><svg viewBox="0 0 24 24"><path d="M3 7h13v10H3zM16 10h4l1 4v3h-5"></path><circle cx="7" cy="18" r="1.6"></circle><circle cx="18" cy="18" r="1.6"></circle></svg>Free shipping on orders over $75</li>
            <li><svg viewBox="0 0 24 24"><path d="m4 12.5 5 5L20 6.5"></path></svg>Free returns within 30 days</li>
            <li><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path></svg>Demo store: no payment is taken</li>
          </ul>
        </div>
      </div>

      <div class="pdp-details">
        <div>
          <h2>About this set</h2>
          <p>${product.description}</p>
          <h2>What is in the box</h2>
          <ul class="feature-list">
            ${product.features.map((feature) => `<li>${feature}</li>`).join('')}
          </ul>
        </div>

        <div class="spec-card">
          <h3>Set details</h3>
          <dl style="margin:0">
            <div class="spec-row"><dt>Set number</dt><dd>${product.itemNo}</dd></div>
            <div class="spec-row"><dt>Theme</dt><dd>${product.theme}</dd></div>
            <div class="spec-row"><dt>Pieces</dt><dd>${numberText(product.pieces)}</dd></div>
            <div class="spec-row"><dt>Age range</dt><dd>${product.ages}</dd></div>
            <div class="spec-row"><dt>Released</dt><dd>${product.released}</dd></div>
            <div class="spec-row"><dt>Minifigures</dt><dd>${product.minifigs}</dd></div>
          </dl>
        </div>
      </div>
    </div>`;

  wireProductPage(product, max);
  updateHeader();
}

function wireProductPage(product, max) {
  const quantity = document.querySelector('#pdp-qty');

  document.querySelector('#minus-qty').addEventListener('click', () => {
    quantity.value = Math.max(1, Number(quantity.value) - 1);
  });

  document.querySelector('#plus-qty').addEventListener('click', () => {
    quantity.value = Math.min(max, Number(quantity.value) + 1);
  });

  document.querySelector('#add-to-cart').addEventListener('click', () => {
    addToCart(product.id, Number(quantity.value));
  });
}

/* ------------------------- cart page ------------------------- */

function totalsHTML(totals) {
  return `
    <div class="summary-row"><span>Items (${totals.count})</span><strong>${money(totals.subtotal)}</strong></div>
    <div class="summary-row"><span>Shipping</span><strong>${totals.shipping === 0 ? 'Free' : money(totals.shipping)}</strong></div>
    <div class="summary-row"><span>Estimated tax</span><strong>${money(totals.tax)}</strong></div>
    <div class="summary-row total"><span>Order total</span><strong>${money(totals.total)}</strong></div>`;
}

function renderCartPage() {
  document.title = 'Your cart · LEGO® Sets';

  const totals = cartTotals();

  if (totals.items.length === 0) {
    app.innerHTML = `
      <div class="wrap page">
        <h1 class="page-title">Your cart</h1>
        ${emptyState(
          'Your cart is empty',
          'Add a set to start. Free shipping starts at $75.',
          '<a class="btn btn-primary" href="#/shop">Browse all sets</a>'
        )}
      </div>`;
    updateHeader();
    return;
  }

  app.innerHTML = `
    <div class="wrap page">
      <h1 class="page-title">Your cart <span>${totals.count} item${totals.count === 1 ? '' : 's'}</span></h1>

      <div class="cart-layout">
        <div class="cart-list">
          ${totals.items.map((item) => {
            const product = item.product;
            const max = Math.min(product.stock, MAX_PER_SET);

            return `
              <article class="cart-item">
                <a href="#/product/${product.id}">
                  <img src="${product.image}" alt="${product.name}" width="104" height="104">
                </a>
                <div class="ci-info">
                  <p class="ci-theme">${product.theme} · Set ${product.itemNo}</p>
                  <h2><a href="#/product/${product.id}">${product.name}</a></h2>
                  <p class="ci-meta">${numberText(product.pieces)} pieces · Ages ${product.ages}</p>
                  <p class="ci-stock ${product.stock <= 5 ? 'low' : ''}">${stockText(product)}</p>
                  <div class="ci-controls">
                    <div class="qty">
                      <button type="button" class="qty-minus" data-id="${product.id}"
                        aria-label="Decrease quantity of ${product.name}" ${item.qty <= 1 ? 'disabled' : ''}>&minus;</button>
                      <input type="number" value="${item.qty}" readonly aria-label="Quantity of ${product.name}">
                      <button type="button" class="qty-plus" data-id="${product.id}"
                        aria-label="Increase quantity of ${product.name}" ${item.qty >= max ? 'disabled' : ''}>+</button>
                    </div>
                    <button type="button" class="link-danger remove-item" data-id="${product.id}">Remove</button>
                  </div>
                </div>
                <div class="ci-price">
                  <span class="ci-line-total">${money(product.price * item.qty)}</span>
                </div>
              </article>`;
          }).join('')}

          <div class="cart-foot">
            <a class="link" href="#/shop">Continue shopping</a>
          </div>
        </div>

        <aside class="summary" aria-label="Order summary">
          <h2>Order summary</h2>
          ${totalsHTML(totals)}
          <a class="btn btn-primary btn-block btn-lg" href="#/checkout">Proceed to checkout</a>
          <p class="summary-note">Demo checkout. No payment is taken.</p>
        </aside>
      </div>
    </div>`;

  wireCartPage();
  updateHeader();
}

function wireCartPage() {
  document.querySelectorAll('.qty-plus').forEach((button) => {
    button.addEventListener('click', () => changeQuantity(button.dataset.id, 1));
  });

  document.querySelectorAll('.qty-minus').forEach((button) => {
    button.addEventListener('click', () => changeQuantity(button.dataset.id, -1));
  });

  document.querySelectorAll('.remove-item').forEach((button) => {
    button.addEventListener('click', () => removeFromCart(button.dataset.id));
  });
}

/* ------------------------- checkout ------------------------- */

function inputField(name, label, placeholder, options = {}) {
  return `
    <div class="field ${options.full ? 'full' : ''}">
      <label for="${name}">${label}</label>
      <input
        id="${name}"
        name="${name}"
        type="${options.type || 'text'}"
        placeholder="${placeholder}"
        ${options.autocomplete ? `autocomplete="${options.autocomplete}"` : ''}
        ${options.inputmode ? `inputmode="${options.inputmode}"` : ''}
        ${options.maxlength ? `maxlength="${options.maxlength}"` : ''}>
      <span class="field-error"></span>
    </div>`;
}

function miniItemsHTML(items) {
  return items.map((item) => `
    <div class="mini-item">
      <img src="${item.product.image}" alt="" width="52" height="52">
      <div>
        <p class="mini-item-name">${item.product.name}</p>
        <p class="mini-item-qty">Qty ${item.qty}</p>
      </div>
      <span class="mini-item-price">${money(item.product.price * item.qty)}</span>
    </div>
  `).join('');
}

function renderCheckoutPage() {
  document.title = 'Checkout · LEGO® Sets';

  const totals = cartTotals();

  if (totals.items.length === 0) {
    app.innerHTML = `
      <div class="wrap page">
        <h1 class="page-title">Checkout</h1>
        ${emptyState(
          'Your cart is empty',
          'Add a set before you check out.',
          '<a class="btn btn-primary" href="#/shop">Browse all sets</a>'
        )}
      </div>`;
    updateHeader();
    return;
  }

  app.innerHTML = `
    <div class="wrap page">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="#/cart">Cart</a><span class="sep">/</span>
        <span class="current">Checkout</span>
      </nav>

      <h1 class="page-title">Checkout</h1>

      <div class="demo-note">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"></circle><path d="M12 8h.01M11 12h1v5h1"></path></svg>
        <span><strong>Demo checkout.</strong> No payment is processed and nothing ships. Use sample details only, and do not enter a real card number.</span>
      </div>

      <form id="checkout-form" class="checkout-layout" novalidate>
        <div class="checkout-main">
          <section class="panel">
            <h2><span class="step-num">1</span>Contact</h2>
            <div class="form-grid">
              ${inputField('email', 'Email address', 'you@example.com', { type: 'email', full: true, autocomplete: 'email', maxlength: '254' })}
              ${inputField('fullName', 'Full name', 'Sam Builder', { full: true, autocomplete: 'name', maxlength: '80' })}
            </div>
          </section>

          <section class="panel">
            <h2><span class="step-num">2</span>Shipping address</h2>
            <div class="form-grid">
              ${inputField('address', 'Street address', '12 Brick Lane', { full: true, autocomplete: 'street-address', maxlength: '120' })}
              ${inputField('city', 'City', 'Springfield', { autocomplete: 'address-level2', maxlength: '60' })}
              ${inputField('zip', 'Postal code', '62704', { autocomplete: 'postal-code', maxlength: '10' })}
            </div>
          </section>

          <section class="panel">
            <h2><span class="step-num">3</span>Payment</h2>
            <div class="form-grid">
              ${inputField('cardNumber', 'Card number', '4242 4242 4242 4242', { full: true, inputmode: 'numeric', autocomplete: 'cc-number', maxlength: '19' })}
              ${inputField('expiry', 'Expiry date', 'MM/YY', { inputmode: 'numeric', maxlength: '5' })}
              ${inputField('cvc', 'Security code', '123', { inputmode: 'numeric', maxlength: '4' })}
            </div>
            <p class="form-note">This form is a demo. It is checked in your browser only. The full card number and security code are not saved.</p>
          </section>

          <button type="submit" class="btn btn-primary btn-lg btn-block">Place order · ${money(totals.total)}</button>
        </div>

        <aside class="summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <div class="mini-items">${miniItemsHTML(totals.items)}</div>
          ${totalsHTML(totals)}
          <p class="summary-note"><a class="link" href="#/cart">Edit cart</a></p>
        </aside>
      </form>
    </div>`;

  wireCheckoutPage();
  updateHeader();
}

function wireCheckoutPage() {
  const form = document.querySelector('#checkout-form');
  const cardNumber = form.querySelector('#cardNumber');
  const expiry = form.querySelector('#expiry');
  const cvc = form.querySelector('#cvc');

  cardNumber.addEventListener('input', () => {
    const digits = cardNumber.value.replace(/\D/g, '').slice(0, 16);
    let formatted = '';

    for (let i = 0; i < digits.length; i += 4) {
      formatted += digits.slice(i, i + 4) + ' ';
    }
    cardNumber.value = formatted.trim();
  });

  expiry.addEventListener('input', () => {
    const digits = expiry.value.replace(/\D/g, '').slice(0, 4);
    expiry.value = digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits;
  });

  cvc.addEventListener('input', () => {
    cvc.value = cvc.value.replace(/\D/g, '').slice(0, 4);
  });

  form.addEventListener('input', (event) => {
    const field = event.target.closest('.field');
    if (field && field.classList.contains('invalid')) {
      setFieldError(event.target, '');
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    placeOrder(form);
  });
}

function setFieldError(input, message) {
  const field = input.closest('.field');
  field.classList.toggle('invalid', Boolean(message));
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  field.querySelector('.field-error').textContent = message;
}

function validExpiry(value) {
  const match = value.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;

  const month = Number(match[1]);
  if (month < 1 || month > 12) return false;

  const endOfMonth = new Date(2000 + Number(match[2]), month, 1);
  return endOfMonth > new Date();
}

function validateCheckout(form) {
  const checks = [
    { name: 'email', message: 'Enter a valid email address.', valid: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) },
    { name: 'fullName', message: 'Enter your full name.', valid: (value) => value.length >= 3 },
    { name: 'address', message: 'Enter your street address.', valid: (value) => value.length >= 5 },
    { name: 'city', message: 'Enter your city.', valid: (value) => value.length >= 2 },
    { name: 'zip', message: 'Enter a valid postal code.', valid: (value) => /^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/.test(value) },
    { name: 'cardNumber', message: 'Enter a 15 or 16 digit card number.', valid: (value) => [15, 16].includes(value.replace(/\D/g, '').length) },
    { name: 'expiry', message: 'Use a future date in MM/YY format.', valid: (value) => validExpiry(value) },
    { name: 'cvc', message: 'Enter a 3 or 4 digit code.', valid: (value) => /^\d{3,4}$/.test(value) }
  ];

  let valid = true;
  let firstInvalid = null;

  checks.forEach((check) => {
    const input = form.elements[check.name];
    const value = input.value.trim();

    if (check.valid(value)) {
      setFieldError(input, '');
    } else {
      setFieldError(input, check.message);
      valid = false;
      if (!firstInvalid) firstInvalid = input;
    }
  });

  if (firstInvalid) firstInvalid.focus();
  return valid;
}

function placeOrder(form) {
  if (!validateCheckout(form)) return;

  const totals = cartTotals();
  if (totals.items.length === 0) {
    renderCartPage();
    return;
  }

  // SECURITY: the full card number is never saved. Only the last four
  // digits go into the order. The CVC is not saved at all.
  const cardDigits = form.elements.cardNumber.value.replace(/\D/g, '');

  const order = {
    id: 'LS-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    date: new Date().toISOString(),
    eta: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
    customer: {
      fullName: form.elements.fullName.value.trim(),
      email: form.elements.email.value.trim(),
      address: form.elements.address.value.trim(),
      city: form.elements.city.value.trim(),
      zip: form.elements.zip.value.trim(),
      expiry: form.elements.expiry.value.trim(),
      last4: cardDigits.slice(-4)
    },
    items: totals.items.map((item) => ({
      id: item.product.id,
      name: item.product.name,
      price: item.product.price,
      qty: item.qty,
      image: item.product.image,
      pieces: item.product.pieces,
      ages: item.product.ages
    })),
    totals: {
      subtotal: totals.subtotal,
      shipping: totals.shipping,
      tax: totals.tax,
      total: totals.total
    }
  };

  localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
  lastOrder = order;

  cart = [];
  saveCart();

  location.hash = '#/order';
  window.scrollTo(0, 0);
}

/* ------------------------- confirmation ------------------------- */

function renderConfirmationPage() {
  document.title = 'Order placed · LEGO® Sets';

  if (!lastOrder) {
    renderNotFound();
    return;
  }

  const customer = lastOrder.customer;
  const firstName = customer.fullName.split(' ')[0];

  app.innerHTML = `
    <div class="wrap page">
      <div class="confirmation">
        <div class="confirm-card">
          <div class="confirm-icon">
            <svg viewBox="0 0 24 24"><path d="m4 12.5 5 5L20 6.5"></path></svg>
          </div>

          <h1>Order placed</h1>
          <p class="confirm-sub">Thank you, ${escapeHtml(firstName)}. This is a demo order, so nothing will be charged or shipped.</p>

          <dl class="order-meta">
            <div><dt>Order number</dt><dd>${lastOrder.id}</dd></div>
            <div><dt>Order date</dt><dd>${formatDate(lastOrder.date)}</dd></div>
            <div><dt>Estimated arrival</dt><dd>${formatArrival(lastOrder.eta)}</dd></div>
            <div><dt>Total</dt><dd>${money(lastOrder.totals.total)}</dd></div>
          </dl>

          <div class="order-items">
            ${lastOrder.items.map((item) => `
              <div class="order-item">
                <img src="${item.image}" alt="" width="64" height="64">
                <div>
                  <h3>${escapeHtml(item.name)}</h3>
                  <p>Qty ${item.qty} · ${numberText(item.pieces)} pieces · Ages ${item.ages}</p>
                </div>
                <span class="line-total">${money(item.price * item.qty)}</span>
              </div>
            `).join('')}
          </div>

          <div class="confirm-cols">
            <div class="info-card">
              <h2>Ship to</h2>
              <p>${escapeHtml(customer.fullName)}<br>
                ${escapeHtml(customer.address)}<br>
                ${escapeHtml(customer.city)} ${escapeHtml(customer.zip)}<br>
                ${escapeHtml(customer.email)}</p>
            </div>
            <div class="info-card">
              <h2>Payment</h2>
              <p class="label">Demo card</p>
              <p>Card ending in ${escapeHtml(customer.last4)}<br>Expires ${escapeHtml(customer.expiry)}</p>
              <p class="label" style="margin-top:12px">Status</p>
              <p>Processing</p>
            </div>
          </div>

          <div class="confirm-actions">
            <a class="btn btn-primary" href="#/shop">Continue shopping</a>
          </div>
        </div>

        <div class="info-card">
          <h2>Order summary</h2>
          <div class="summary-row"><span>Items</span><strong>${money(lastOrder.totals.subtotal)}</strong></div>
          <div class="summary-row"><span>Shipping</span><strong>${lastOrder.totals.shipping === 0 ? 'Free' : money(lastOrder.totals.shipping)}</strong></div>
          <div class="summary-row"><span>Estimated tax</span><strong>${money(lastOrder.totals.tax)}</strong></div>
          <div class="summary-row total"><span>Total</span><strong>${money(lastOrder.totals.total)}</strong></div>
        </div>
      </div>
    </div>`;

  updateHeader();
}

function renderNotFound() {
  document.title = 'Page not found · LEGO® Sets';
  app.innerHTML = `
    <div class="wrap page">
      ${emptyState(
        'We cannot find that page',
        'It may be out of the catalog in this demo.',
        '<a class="btn btn-primary" href="#/shop">Browse all sets</a>'
      )}
    </div>`;
  updateHeader();
}

/* ------------------------- header and routing ------------------------- */

function updateHeader(animate = false) {
  const badge = document.querySelector('#cart-count');
  const searchInput = document.querySelector('#search-input');
  const count = cartTotals().count;

  badge.textContent = count;
  badge.classList.toggle('is-empty', count === 0);

  if (animate && count > 0) {
    badge.classList.remove('pulse');
    void badge.offsetWidth;
    badge.classList.add('pulse');
  }

  if (document.activeElement !== searchInput) {
    searchInput.value = search;
  }
}

function showCatalog() {
  if (location.hash === '#/shop' || location.hash === '') {
    renderCatalogPage();
  } else {
    location.hash = '#/shop';
  }
  window.scrollTo(0, 0);
}

function setupHeader() {
  const form = document.querySelector('#search-form');
  const input = document.querySelector('#search-input');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    search = input.value.trim();
    showCatalog();
  });

  document.querySelector('.skip-link').addEventListener('click', (event) => {
    event.preventDefault();
    app.focus();
  });
}

function showPage() {
  const parts = location.hash.replace('#/', '').split('/');
  const page = parts[0];

  if (page === 'product') renderProductPage(parts[1]);
  else if (page === 'cart') renderCartPage();
  else if (page === 'checkout') renderCheckoutPage();
  else if (page === 'order') renderConfirmationPage();
  else renderCatalogPage();

  window.scrollTo(0, 0);
}

/* ------------------------- start ------------------------- */

setupHeader();
window.addEventListener('hashchange', showPage);

if (!location.hash) {
  history.replaceState(null, '', '#/shop');
}

showPage();
