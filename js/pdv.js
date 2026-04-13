/**
 * PDV — Tela principal de ponto de venda
 * Grade de produtos, carrinho, checkout e finalização de venda
 */
const PDV = (() => {
  const CATEGORIES = ['Todos', 'Fritos', 'Assados', 'Bebidas', 'Doces', 'Outros'];

  let cart = [];
  let selectedPayment = null;
  let currentCategory = 'Todos';
  let searchQuery = '';
  let initialized = false;

  // ═══════════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════════
  function init() {
    if (!initialized) {
      setupSearch();
      initialized = true;
    }
    renderCategoryFilters();
    renderProducts();
    renderCart();
  }

  // ═══════════════════════════════════════════════
  // FILTROS DE CATEGORIA
  // ═══════════════════════════════════════════════
  function renderCategoryFilters() {
    const container = document.getElementById('pdv-categories');
    if (!container) return;

    container.innerHTML = CATEGORIES.map(cat => `
      <button class="category-btn ${cat === currentCategory ? 'active' : ''}" data-category="${cat}">
        ${cat}
      </button>
    `).join('');

    container.querySelectorAll('.category-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        currentCategory = btn.dataset.category;
        container.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderProducts();
      });
    });
  }

  // ═══════════════════════════════════════════════
  // GRADE DE PRODUTOS
  // ═══════════════════════════════════════════════
  function renderProducts() {
    const container = document.getElementById('pdv-products');
    if (!container) return;

    let products = Storage.getProducts().filter(p => p.active);

    if (currentCategory !== 'Todos') {
      products = products.filter(p => p.category === currentCategory);
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      products = products.filter(p => p.name.toLowerCase().includes(q));
    }

    if (products.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🔍</div>
          <div class="empty-text">Nenhum produto encontrado</div>
        </div>`;
      return;
    }

    container.innerHTML = products.map(p => {
      const inCart = cart.find(i => i.productId === p.id);
      return `
        <button class="product-card ${inCart ? 'in-cart' : ''}" data-id="${p.id}" id="prod-card-${p.id}">
          ${inCart ? `<div class="product-qty-badge">${inCart.qty}</div>` : ''}
          <div class="product-emoji">${p.emoji || '🍽️'}</div>
          <div class="product-name">${p.name}</div>
          <div class="product-price">${App.formatCurrency(p.price)}</div>
        </button>`;
    }).join('');

    container.querySelectorAll('.product-card').forEach(card => {
      card.addEventListener('click', () => {
        addToCart(card.dataset.id);
        card.classList.add('clicked');
        setTimeout(() => card.classList.remove('clicked'), 200);
      });
    });
  }

  // ═══════════════════════════════════════════════
  // BUSCA
  // ═══════════════════════════════════════════════
  function setupSearch() {
    const input = document.getElementById('pdv-search');
    if (!input) return;
    input.addEventListener('input', e => {
      searchQuery = e.target.value;
      renderProducts();
    });
  }

  // ═══════════════════════════════════════════════
  // CARRINHO
  // ═══════════════════════════════════════════════
  function addToCart(productId) {
    const product = Storage.getProducts().find(p => p.id === productId);
    if (!product) return;

    const existing = cart.find(i => i.productId === productId);
    if (existing) {
      existing.qty++;
      existing.subtotal = existing.qty * existing.price;
    } else {
      cart.push({ productId, name: product.name, price: product.price, qty: 1, subtotal: product.price });
    }

    renderCart();
    renderProducts(); // atualiza badges
  }

  function updateQty(productId, delta) {
    const item = cart.find(i => i.productId === productId);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter(i => i.productId !== productId);
    } else {
      item.subtotal = item.qty * item.price;
    }
    renderCart();
    renderProducts();
  }

  function removeFromCart(productId) {
    cart = cart.filter(i => i.productId !== productId);
    renderCart();
    renderProducts();
  }

  function getTotal() {
    return cart.reduce((sum, i) => sum + i.subtotal, 0);
  }

  function renderCart() {
    const container  = document.getElementById('cart-items');
    const totalEl    = document.getElementById('cart-total');
    const countEl    = document.getElementById('cart-count');
    const checkoutBtn = document.getElementById('cart-checkout-btn');
    if (!container) return;

    if (cart.length === 0) {
      container.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🛒</div>
          <div class="cart-empty-text">Carrinho vazio</div>
          <div class="cart-empty-sub">Toque nos produtos para adicionar</div>
        </div>`;
    } else {
      container.innerHTML = cart.map(item => `
        <div class="cart-item" id="cart-item-${item.productId}">
          <div class="cart-item-info">
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-price">${App.formatCurrency(item.subtotal)}</div>
          </div>
          <div class="cart-item-controls">
            <button class="qty-btn minus" data-id="${item.productId}" data-delta="-1">−</button>
            <span class="qty-value">${item.qty}</span>
            <button class="qty-btn plus" data-id="${item.productId}" data-delta="1">+</button>
            <button class="remove-btn" data-id="${item.productId}" title="Remover">✕</button>
          </div>
        </div>`).join('');

      container.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => updateQty(btn.dataset.id, parseInt(btn.dataset.delta)));
      });
      container.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
      });
    }

    const total = getTotal();
    const count = cart.reduce((s, i) => s + i.qty, 0);
    if (totalEl) totalEl.textContent = App.formatCurrency(total);
    if (countEl) { countEl.textContent = count; countEl.style.display = count > 0 ? 'inline-flex' : 'none'; }
    if (checkoutBtn) checkoutBtn.disabled = cart.length === 0;
  }

  function clearCart() {
    if (cart.length === 0) return;
    App.confirm('Deseja limpar o carrinho?', 'Limpar Carrinho', () => {
      cart = [];
      renderCart();
      renderProducts();
    });
  }

  // ═══════════════════════════════════════════════
  // CHECKOUT
  // ═══════════════════════════════════════════════
  function openCheckout() {
    if (cart.length === 0) return;
    selectedPayment = null;

    App.modal.show('modal-checkout');

    // Sumário dos itens
    document.getElementById('checkout-summary').innerHTML = cart.map(i => `
      <div class="checkout-item">
        <span>${i.name} × ${i.qty}</span>
        <span>${App.formatCurrency(i.subtotal)}</span>
      </div>`).join('');

    document.getElementById('checkout-total').textContent = App.formatCurrency(getTotal());
    document.getElementById('checkout-cash-row').style.display = 'none';
    document.getElementById('checkout-change-row').style.display = 'none';
    document.getElementById('checkout-amount-paid').value = '';

    // Reset botões de pagamento
    document.querySelectorAll('.payment-method-btn').forEach(btn => btn.classList.remove('active'));
  }

  function selectPayment(method) {
    selectedPayment = method;
    document.querySelectorAll('.payment-method-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.method === method);
    });

    const cashRow   = document.getElementById('checkout-cash-row');
    const changeRow = document.getElementById('checkout-change-row');

    if (method === 'Dinheiro') {
      cashRow.style.display = 'flex';
      document.getElementById('checkout-amount-paid').focus();
    } else {
      cashRow.style.display = 'none';
      changeRow.style.display = 'none';
    }
  }

  function updateChange() {
    const paid   = parseFloat(document.getElementById('checkout-amount-paid').value) || 0;
    const total  = getTotal();
    const change = paid - total;
    const changeRow = document.getElementById('checkout-change-row');
    const changeEl  = document.getElementById('checkout-change');

    if (paid > 0) {
      changeRow.style.display = 'flex';
      if (change >= 0) {
        changeEl.textContent = App.formatCurrency(change);
        changeEl.className = 'checkout-value positive';
      } else {
        changeEl.textContent = `Falta ${App.formatCurrency(-change)}`;
        changeEl.className = 'checkout-value negative';
      }
    } else {
      changeRow.style.display = 'none';
    }
  }

  function finalizeSale() {
    if (!selectedPayment) {
      App.toast('Selecione a forma de pagamento', 'warning');
      return;
    }

    const total = getTotal();
    let amountPaid = total;
    let change = 0;

    if (selectedPayment === 'Dinheiro') {
      amountPaid = parseFloat(document.getElementById('checkout-amount-paid').value) || 0;
      if (amountPaid < total) {
        App.toast('Valor pago é insuficiente', 'error');
        return;
      }
      change = amountPaid - total;
    }

    const sale = Storage.addSale({ items: [...cart], total, paymentMethod: selectedPayment, amountPaid, change });

    App.modal.hide();

    // Sucesso
    setTimeout(() => {
      App.modal.show('modal-sale-success');
      document.getElementById('success-total').textContent = App.formatCurrency(sale.total);
      document.getElementById('success-payment').textContent = sale.paymentMethod;

      const changeRow = document.getElementById('success-change-row');
      const changeEl  = document.getElementById('success-change');
      if (sale.change > 0) {
        changeRow.style.display = 'flex';
        changeEl.textContent = App.formatCurrency(sale.change);
      } else {
        changeRow.style.display = 'none';
      }

      document.getElementById('success-new-sale-btn').onclick = () => App.modal.hide();
    }, 300);

    cart = [];
    renderCart();
    renderProducts();
  }

  return { init, addToCart, openCheckout, clearCart, selectPayment, updateChange, finalizeSale };
})();
