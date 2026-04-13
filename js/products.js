/**
 * Products — Gestão de produtos
 * CRUD completo com categorias e seletor de emoji
 */
const Products = (() => {
  const CATEGORIES = ['Fritos', 'Assados', 'Bebidas', 'Doces', 'Outros'];
  const EMOJIS = [
    '🍗','🥟','🫓','🧀','🥙','🥧','🌀','🫔','🥐','🥨',
    '🍕','🌮','🥗','🍱','🍢','🧆','🍩','🥜','🫙','🍫',
    '🥤','🧃','💧','☕','🧋','🍺','🫖','🍵','🥛','🧊',
  ];

  let editingId = null;

  // ═══════════════════════════════════════════════
  // INIT & RENDER
  // ═══════════════════════════════════════════════
  function init() {
    render();
  }

  function render() {
    const container = document.getElementById('products-list');
    if (!container) return;

    const products = Storage.getProducts();

    if (products.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📦</div>
          <div class="empty-text">Nenhum produto cadastrado</div>
          <button class="btn btn-primary" onclick="Products.openForm()">+ Adicionar Produto</button>
        </div>`;
      return;
    }

    // Agrupa por categoria
    const grouped = {};
    products.forEach(p => {
      if (!grouped[p.category]) grouped[p.category] = [];
      grouped[p.category].push(p);
    });

    container.innerHTML = Object.entries(grouped).map(([category, prods]) => `
      <div class="products-group">
        <div class="products-group-header">
          <h3 class="products-group-title">${category}</h3>
          <span class="products-group-count">${prods.length} produto${prods.length !== 1 ? 's' : ''}</span>
        </div>
        <div class="products-group-list">
          ${prods.map(p => `
            <div class="product-row ${p.active ? '' : 'inactive'}" id="prod-row-${p.id}">
              <div class="product-row-emoji">${p.emoji || '🍽️'}</div>
              <div class="product-row-info">
                <div class="product-row-name">${p.name}</div>
                <div class="product-row-meta">
                  <span class="product-row-price">${App.formatCurrency(p.price)}</span>
                  <span class="category-tag">${p.category}</span>
                </div>
              </div>
              <label class="toggle-switch" title="${p.active ? 'Ativo — clique para desativar' : 'Inativo — clique para ativar'}">
                <input type="checkbox" ${p.active ? 'checked' : ''}
                       onchange="Products.toggleActive('${p.id}', this.checked)">
                <span class="toggle-slider"></span>
              </label>
              <div class="product-row-actions">
                <button class="btn-icon" onclick="Products.openForm('${p.id}')" title="Editar">✏️</button>
                <button class="btn-icon btn-icon-danger" onclick="Products.deleteProduct('${p.id}')" title="Excluir">🗑️</button>
              </div>
            </div>`).join('')}
        </div>
      </div>`).join('');
  }

  // ═══════════════════════════════════════════════
  // FORMULÁRIO
  // ═══════════════════════════════════════════════
  function openForm(id = null) {
    editingId = id;
    const product = id ? Storage.getProducts().find(p => p.id === id) : null;

    App.modal.show('modal-product');
    document.getElementById('product-form-title').textContent = id ? 'Editar Produto' : 'Novo Produto';
    document.getElementById('product-name').value     = product?.name || '';
    document.getElementById('product-price').value    = product?.price || '';
    document.getElementById('product-category').value = product?.category || CATEGORIES[0];

    renderEmojiPicker(product?.emoji || '🍗');

    document.getElementById('product-form').onsubmit = e => {
      e.preventDefault();
      saveProduct();
    };
  }

  function renderEmojiPicker(selected) {
    const container = document.getElementById('emoji-picker');
    if (!container) return;
    container.innerHTML = EMOJIS.map(emoji => `
      <button type="button" class="emoji-btn ${emoji === selected ? 'active' : ''}"
              data-emoji="${emoji}" onclick="Products.selectEmoji('${emoji}')">${emoji}</button>
    `).join('');
  }

  function selectEmoji(emoji) {
    document.querySelectorAll('.emoji-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.emoji === emoji);
    });
  }

  function getSelectedEmoji() {
    const btn = document.querySelector('.emoji-btn.active');
    return btn ? btn.dataset.emoji : '🍽️';
  }

  function saveProduct() {
    const name     = document.getElementById('product-name').value.trim();
    const price    = parseFloat(document.getElementById('product-price').value);
    const category = document.getElementById('product-category').value;
    const emoji    = getSelectedEmoji();

    if (!name)              { App.toast('Nome é obrigatório', 'error'); return; }
    if (isNaN(price) || price <= 0) { App.toast('Preço inválido', 'error'); return; }

    if (editingId) {
      Storage.updateProduct(editingId, { name, price, category, emoji });
      App.toast(`"${name}" atualizado!`, 'success');
    } else {
      Storage.addProduct({ name, price, category, emoji, active: true });
      App.toast(`"${name}" cadastrado!`, 'success');
    }

    App.modal.hide();
    render();
  }

  // ═══════════════════════════════════════════════
  // AÇÕES
  // ═══════════════════════════════════════════════
  function toggleActive(id, active) {
    Storage.updateProduct(id, { active });
    const row = document.getElementById(`prod-row-${id}`);
    if (row) row.classList.toggle('inactive', !active);
    App.toast(active ? 'Produto ativado' : 'Produto desativado', 'info');
  }

  function deleteProduct(id) {
    const product = Storage.getProducts().find(p => p.id === id);
    App.confirm(
      `Excluir "${product?.name}"? Esta ação não pode ser desfeita.`,
      'Excluir Produto',
      () => {
        Storage.deleteProduct(id);
        App.toast('Produto excluído', 'success');
        render();
      }
    );
  }

  return { init, render, openForm, saveProduct, selectEmoji, toggleActive, deleteProduct };
})();
