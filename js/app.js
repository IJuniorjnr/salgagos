/**
 * App — Núcleo da aplicação
 * Roteamento SPA, relógio, toasts, modais, utilitários
 */
const App = (() => {

  // ═══════════════════════════════════════════════
  // POLYFILL — CanvasRenderingContext2D.roundRect
  // ═══════════════════════════════════════════════
  function polyfills() {
    if (!CanvasRenderingContext2D.prototype.roundRect) {
      CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
        if (typeof r === 'undefined') r = 0;
        this.beginPath();
        this.moveTo(x + r, y);
        this.lineTo(x + w - r, y);
        this.arcTo(x + w, y, x + w, y + r, r);
        this.lineTo(x + w, y + h - r);
        this.arcTo(x + w, y + h, x + w - r, y + h, r);
        this.lineTo(x + r, y + h);
        this.arcTo(x, y + h, x, y + h - r, r);
        this.lineTo(x, y + r);
        this.arcTo(x, y, x + r, y, r);
        this.closePath();
        return this;
      };
    }
  }

  // ═══════════════════════════════════════════════
  // RELÓGIO
  // ═══════════════════════════════════════════════
  function updateClock() {
    const now = new Date();
    const timeEl = document.getElementById('current-time');
    const dateEl = document.getElementById('current-date');
    if (timeEl) timeEl.textContent = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (dateEl) dateEl.textContent = now.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
  }

  // ═══════════════════════════════════════════════
  // NAVEGAÇÃO
  // ═══════════════════════════════════════════════
  function navigate(page) {
    const validPages = ['pdv', 'produtos', 'relatorios', 'historico'];
    if (!validPages.includes(page)) page = 'pdv';

    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.page === page);
    });

    document.querySelectorAll('.page').forEach(p => {
      p.classList.toggle('hidden', p.id !== `page-${page}`);
    });

    switch (page) {
      case 'pdv':        PDV.init();       break;
      case 'produtos':   Products.init();  break;
      case 'relatorios': Reports.init();   break;
      case 'historico':  History.init();   break;
    }

    window.location.hash = page;
    // Close mobile menu if open
    document.getElementById('sidebar').classList.remove('mobile-open');
  }

  // ═══════════════════════════════════════════════
  // TOASTS
  // ═══════════════════════════════════════════════
  function toast(message, type = 'success', duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    el.innerHTML = `<span class="toast-icon">${icons[type] || '✓'}</span><span class="toast-message">${message}</span>`;

    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));

    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 350);
    }, duration);
  }

  // ═══════════════════════════════════════════════
  // MODAIS
  // ═══════════════════════════════════════════════
  const modal = {
    show(modalId) {
      const overlay = document.getElementById('modal-overlay');
      const modalEl = document.getElementById(modalId);
      if (!modalEl) return null;

      overlay.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
      overlay.classList.remove('hidden');
      modalEl.classList.remove('hidden');

      requestAnimationFrame(() => {
        overlay.classList.add('show');
        modalEl.classList.add('show');
      });

      return modalEl;
    },

    hide() {
      const overlay = document.getElementById('modal-overlay');
      overlay.classList.remove('show');
      setTimeout(() => {
        overlay.classList.add('hidden');
        overlay.querySelectorAll('.modal').forEach(m => {
          m.classList.remove('show');
          m.classList.add('hidden');
        });
      }, 250);
    },
  };

  // ═══════════════════════════════════════════════
  // CONFIRMAÇÃO
  // ═══════════════════════════════════════════════
  function confirm(message, title, onConfirm) {
    modal.show('modal-confirm');
    document.getElementById('confirm-title').textContent = title || 'Confirmar';
    document.getElementById('confirm-message').textContent = message;

    document.getElementById('confirm-ok-btn').onclick = () => {
      modal.hide();
      if (typeof onConfirm === 'function') onConfirm();
    };
    document.getElementById('confirm-cancel-btn').onclick = () => modal.hide();
  }

  // ═══════════════════════════════════════════════
  // UTILITÁRIOS
  // ═══════════════════════════════════════════════
  function formatCurrency(amount) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount || 0);
  }

  function formatDate(isoString, opts = {}) {
    const defaults = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(isoString).toLocaleString('pt-BR', { ...defaults, ...opts });
  }

  function startOfDay(date) {
    const d = new Date(date); d.setHours(0, 0, 0, 0); return d;
  }

  function endOfDay(date) {
    const d = new Date(date); d.setHours(23, 59, 59, 999); return d;
  }

  // ═══════════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════════
  function init() {
    polyfills();
    Storage.seedProducts();

    updateClock();
    setInterval(updateClock, 1000);

    // Navegação via links
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        navigate(link.dataset.page);
      });
    });

    // Fechar modal clicando no overlay
    document.getElementById('modal-overlay').addEventListener('click', e => {
      if (e.target.id === 'modal-overlay') modal.hide();
    });

    // ESC fecha modal
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') modal.hide();
    });

    // Botão hamburguer (mobile)
    const hamburger = document.getElementById('hamburger-btn');
    if (hamburger) {
      hamburger.addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('mobile-open');
      });
    }

    // Rota inicial
    const hash = window.location.hash.replace('#', '') || 'pdv';
    navigate(hash);
  }

  return {
    init, navigate, toast, modal, confirm,
    formatCurrency, formatDate, startOfDay, endOfDay,
  };
})();

document.addEventListener('DOMContentLoaded', App.init);
