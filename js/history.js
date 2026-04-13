/**
 * History — Histórico de Vendas
 * Listagem, filtros, detalhes e cancelamento de vendas
 */
const History = (() => {
  const PAYMENT_CLASSES = {
    'PIX': 'pix', 'Dinheiro': 'cash', 'Débito': 'debit', 'Crédito': 'credit',
  };

  let filterPayment = 'Todos';
  let filterDate    = 'todos';

  // ═══════════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════════
  function init() {
    setupFilters();
    render();
  }

  function setupFilters() {
    const payEl = document.getElementById('history-filter-payment');
    const dateEl = document.getElementById('history-filter-date');
    if (payEl)  payEl.onchange  = () => { filterPayment = payEl.value;  render(); };
    if (dateEl) dateEl.onchange = () => { filterDate    = dateEl.value; render(); };
  }

  // ═══════════════════════════════════════════════
  // FILTRAGEM
  // ═══════════════════════════════════════════════
  function getFiltered() {
    let sales = Storage.getSales();
    const now = new Date();

    switch (filterDate) {
      case 'hoje': {
        const s = App.startOfDay(now), e = App.endOfDay(now);
        sales = sales.filter(v => { const d = new Date(v.date); return d >= s && d <= e; });
        break;
      }
      case 'ontem': {
        const ontem = new Date(now); ontem.setDate(ontem.getDate() - 1);
        const s = App.startOfDay(ontem), e = App.endOfDay(ontem);
        sales = sales.filter(v => { const d = new Date(v.date); return d >= s && d <= e; });
        break;
      }
      case 'semana': {
        const semana = new Date(now); semana.setDate(semana.getDate() - 7);
        sales = sales.filter(v => new Date(v.date) >= semana);
        break;
      }
    }

    if (filterPayment !== 'Todos') {
      sales = sales.filter(s => s.paymentMethod === filterPayment);
    }

    return sales;
  }

  // ═══════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════
  function render() {
    const container = document.getElementById('history-list');
    if (!container) return;

    const sales = getFiltered();

    if (sales.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🗂️</div>
          <div class="empty-text">Nenhuma venda encontrada</div>
          <div class="empty-sub">Tente ajustar os filtros</div>
        </div>`;
      return;
    }

    container.innerHTML = sales.map(sale => {
      const payClass = PAYMENT_CLASSES[sale.paymentMethod] || 'cash';
      const preview  = sale.items.slice(0, 3).map(i => `${i.qty}× ${i.name}`).join(', ')
                     + (sale.items.length > 3 ? ` +${sale.items.length - 3}` : '');
      return `
        <div class="sale-row ${sale.cancelled ? 'cancelled' : ''}" id="sale-${sale.id}">
          <div class="sale-row-main" onclick="History.showDetail('${sale.id}')">
            <div class="sale-row-left">
              <div class="sale-date">${App.formatDate(sale.date)}</div>
              <div class="sale-preview">${preview}</div>
            </div>
            <div class="sale-row-right">
              <div class="sale-total ${sale.cancelled ? 'line-through' : ''}">${App.formatCurrency(sale.total)}</div>
              <span class="payment-badge payment-${payClass}">${sale.paymentMethod}</span>
              ${sale.cancelled ? '<span class="cancelled-badge">Cancelada</span>' : ''}
            </div>
          </div>
          <div class="sale-row-actions">
            <button class="btn-icon" onclick="History.showDetail('${sale.id}')" title="Ver detalhes">👁️</button>
            ${!sale.cancelled ? `<button class="btn-icon btn-icon-danger" onclick="History.cancelSale('${sale.id}')" title="Cancelar venda">✕</button>` : ''}
          </div>
        </div>`;
    }).join('');
  }

  // ═══════════════════════════════════════════════
  // DETALHE
  // ═══════════════════════════════════════════════
  function showDetail(saleId) {
    const sale = Storage.getSales().find(s => s.id === saleId);
    if (!sale) return;

    App.modal.show('modal-sale-detail');

    const payClass = PAYMENT_CLASSES[sale.paymentMethod] || 'cash';

    document.getElementById('detail-date').textContent = App.formatDate(sale.date);
    document.getElementById('detail-payment').innerHTML = `
      <span class="payment-badge payment-${payClass}">${sale.paymentMethod}</span>
      ${sale.cancelled ? '<span class="cancelled-badge">Cancelada</span>' : ''}`;

    document.getElementById('detail-items').innerHTML = sale.items.map(item => `
      <div class="detail-item">
        <span class="detail-item-name">${item.name}</span>
        <span class="detail-item-qty">× ${item.qty}</span>
        <span class="detail-item-price">${App.formatCurrency(item.subtotal)}</span>
      </div>`).join('');

    document.getElementById('detail-total').textContent = App.formatCurrency(sale.total);

    const changeRow = document.getElementById('detail-change-row');
    if (sale.change > 0) {
      changeRow.style.display = 'flex';
      document.getElementById('detail-change').textContent = App.formatCurrency(sale.change);
    } else {
      changeRow.style.display = 'none';
    }

    const cancelBtn = document.getElementById('detail-cancel-btn');
    if (cancelBtn) {
      if (sale.cancelled) {
        cancelBtn.style.display = 'none';
      } else {
        cancelBtn.style.display = '';
        cancelBtn.onclick = () => {
          App.modal.hide();
          setTimeout(() => cancelSale(saleId), 300);
        };
      }
    }
  }

  // ═══════════════════════════════════════════════
  // CANCELAMENTO
  // ═══════════════════════════════════════════════
  function cancelSale(saleId) {
    const sale = Storage.getSales().find(s => s.id === saleId);
    App.confirm(
      `Cancelar a venda de ${App.formatCurrency(sale?.total || 0)}? Esta ação não pode ser desfeita.`,
      'Cancelar Venda',
      () => {
        Storage.cancelSale(saleId);
        App.toast('Venda cancelada', 'warning');
        render();
      }
    );
  }

  return { init, showDetail, cancelSale };
})();
