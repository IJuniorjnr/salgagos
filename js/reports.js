/**
 * Reports — Relatórios e Dashboard
 * Resumo de vendas, gráfico de pagamentos e ranking de produtos
 */
const Reports = (() => {
  let startDate = null;
  let endDate   = null;

  const PAYMENT_COLORS = {
    'PIX':      '#00d97e',
    'Dinheiro': '#22c55e',
    'Débito':   '#3b82f6',
    'Crédito':  '#8b5cf6',
  };

  // ═══════════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════════
  function init() {
    setupFilters();
    setFilter('hoje');
  }

  // ═══════════════════════════════════════════════
  // FILTROS DE PERÍODO
  // ═══════════════════════════════════════════════
  function setupFilters() {
    document.querySelectorAll('.report-filter-btn').forEach(btn => {
      btn.onclick = () => setFilter(btn.dataset.period);
    });
  }

  function setFilter(period) {
    document.querySelectorAll('.report-filter-btn').forEach(b => b.classList.remove('active'));
    const btn = document.querySelector(`[data-period="${period}"]`);
    if (btn) btn.classList.add('active');

    const now = new Date();
    switch (period) {
      case 'hoje':
        startDate = App.startOfDay(now);
        endDate   = App.endOfDay(now);
        break;
      case 'ontem': {
        const ontem = new Date(now); ontem.setDate(ontem.getDate() - 1);
        startDate   = App.startOfDay(ontem);
        endDate     = App.endOfDay(ontem);
        break;
      }
      case 'semana': {
        const semana = new Date(now); semana.setDate(semana.getDate() - 7);
        startDate    = App.startOfDay(semana);
        endDate      = App.endOfDay(now);
        break;
      }
      case 'mes': {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate   = App.endOfDay(now);
        break;
      }
    }
    loadData();
  }

  // ═══════════════════════════════════════════════
  // DADOS
  // ═══════════════════════════════════════════════
  function loadData() {
    const sales = Storage.getSales().filter(s => {
      if (s.cancelled) return false;
      const d = new Date(s.date);
      return d >= startDate && d <= endDate;
    });

    renderSummary(sales);

    // Aguarda frame para canvases serem visíveis
    requestAnimationFrame(() => {
      renderPaymentChart(sales);
      renderTopProducts(sales);
    });
  }

  // ═══════════════════════════════════════════════
  // CARDS DE RESUMO
  // ═══════════════════════════════════════════════
  function renderSummary(sales) {
    const total = sales.reduce((s, v) => s + v.total, 0);
    const count = sales.length;
    const avg   = count > 0 ? total / count : 0;

    const prodQtys = {};
    sales.forEach(s => s.items.forEach(i => {
      prodQtys[i.name] = (prodQtys[i.name] || 0) + i.qty;
    }));
    const topProd = Object.entries(prodQtys).sort((a, b) => b[1] - a[1])[0];

    setText('report-total-revenue', App.formatCurrency(total));
    setText('report-total-sales',   count.toString());
    setText('report-avg-ticket',    App.formatCurrency(avg));
    setText('report-top-product',   topProd ? `${topProd[0]} (${topProd[1]}×)` : '—');
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  // ═══════════════════════════════════════════════
  // GRÁFICO DONUT — Formas de Pagamento
  // ═══════════════════════════════════════════════
  function renderPaymentChart(sales) {
    const canvas = document.getElementById('payment-chart');
    if (!canvas) return;

    const container = canvas.parentElement;
    const size = Math.min(container.clientWidth || 220, 220);
    canvas.width  = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d');
    const methods = {};
    sales.forEach(s => {
      methods[s.paymentMethod] = (methods[s.paymentMethod] || 0) + s.total;
    });

    drawDonut(ctx, size, size, methods);
    renderPaymentLegend(methods);
  }

  function drawDonut(ctx, w, h, data) {
    ctx.clearRect(0, 0, w, h);

    const entries = Object.entries(data);
    const total   = entries.reduce((s, [, v]) => s + v, 0);
    const cx = w / 2, cy = h / 2;
    const outerR = Math.min(w, h) / 2 - 6;
    const innerR = outerR * 0.58;

    if (total === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.arc(cx, cy, outerR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e2232';
      ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.font = '13px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Sem vendas', cx, cy);
      return;
    }

    let angle = -Math.PI / 2;
    entries.forEach(([method, value]) => {
      const slice = (value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outerR, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = PAYMENT_COLORS[method] || '#888';
      ctx.fill();
      angle += slice;
    });

    // Buraco do donut
    ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = '#1e2232'; ctx.fill();

    // Texto central
    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 14px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(App.formatCurrency(total), cx, cy);
  }

  function renderPaymentLegend(methods) {
    const container = document.getElementById('payment-legend');
    if (!container) return;

    const total = Object.values(methods).reduce((s, v) => s + v, 0);

    if (Object.keys(methods).length === 0) {
      container.innerHTML = '<div class="legend-empty">Nenhuma venda no período</div>';
      return;
    }

    container.innerHTML = Object.entries(methods)
      .sort((a, b) => b[1] - a[1])
      .map(([method, value]) => `
        <div class="legend-item">
          <span class="legend-color" style="background:${PAYMENT_COLORS[method] || '#888'}"></span>
          <span class="legend-label">${method}</span>
          <span class="legend-pct">${((value / total) * 100).toFixed(0)}%</span>
          <span class="legend-value">${App.formatCurrency(value)}</span>
        </div>`).join('');
  }

  // ═══════════════════════════════════════════════
  // GRÁFICO BARS — Top Produtos
  // ═══════════════════════════════════════════════
  function renderTopProducts(sales) {
    const canvas = document.getElementById('products-chart');
    if (!canvas) return;

    const container = canvas.parentElement;
    const w = container.clientWidth || 420;
    canvas.width  = w;
    canvas.height = 220;

    const ctx = canvas.getContext('2d');
    const prodQtys = {};
    sales.forEach(s => s.items.forEach(i => {
      prodQtys[i.name] = (prodQtys[i.name] || 0) + i.qty;
    }));

    const data = Object.entries(prodQtys).sort((a, b) => b[1] - a[1]).slice(0, 5);
    drawBars(ctx, w, 220, data);
  }

  function drawBars(ctx, w, h, data) {
    ctx.clearRect(0, 0, w, h);

    if (data.length === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.font = '14px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Nenhuma venda no período', w / 2, h / 2);
      return;
    }

    const maxVal   = Math.max(...data.map(([, v]) => v));
    const barH     = 30;
    const gap      = 12;
    const labelW   = 128;
    const padRight = 48;
    const padTop   = 8;
    const barAreaW = w - labelW - padRight;

    data.forEach(([name, value], i) => {
      const y  = padTop + i * (barH + gap);
      const bw = (value / maxVal) * barAreaW;

      // Label
      ctx.fillStyle    = '#94a3b8';
      ctx.font         = '13px Outfit, sans-serif';
      ctx.textAlign    = 'right';
      ctx.textBaseline = 'middle';
      const label = name.length > 15 ? name.slice(0, 14) + '…' : name;
      ctx.fillText(label, labelW - 8, y + barH / 2);

      // Background bar
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.roundRect(labelW, y, barAreaW, barH, 6);
      ctx.fill();

      // Gradient bar
      const grad = ctx.createLinearGradient(labelW, 0, labelW + barAreaW, 0);
      grad.addColorStop(0, '#f97316');
      grad.addColorStop(1, '#fbbf24');
      ctx.fillStyle = grad;
      if (bw > 0) { ctx.roundRect(labelW, y, bw, barH, 6); ctx.fill(); }

      // Valor
      ctx.fillStyle    = '#f1f5f9';
      ctx.font         = 'bold 13px Outfit, sans-serif';
      ctx.textAlign    = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${value}×`, labelW + bw + 8, y + barH / 2);
    });
  }

  return { init };
})();
