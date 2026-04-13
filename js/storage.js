/**
 * Storage — Camada de dados usando localStorage
 * Gerencia produtos e vendas do PDV
 */
const Storage = (() => {
  const KEYS = {
    PRODUCTS: 'pdv_products',
    SALES: 'pdv_sales',
  };

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
  }

  // ═══════════════════════════════════════════════
  // PRODUTOS
  // ═══════════════════════════════════════════════

  function getProducts() {
    try {
      const raw = localStorage.getItem(KEYS.PRODUCTS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Erro ao ler produtos:', e);
      return [];
    }
  }

  function saveProducts(products) {
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
  }

  function addProduct(product) {
    const products = getProducts();
    const newProduct = {
      ...product,
      id: generateId(),
      active: product.active !== false,
      createdAt: new Date().toISOString(),
    };
    products.push(newProduct);
    saveProducts(products);
    return newProduct;
  }

  function updateProduct(id, data) {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === id);
    if (idx === -1) return null;
    products[idx] = { ...products[idx], ...data, updatedAt: new Date().toISOString() };
    saveProducts(products);
    return products[idx];
  }

  function deleteProduct(id) {
    saveProducts(getProducts().filter(p => p.id !== id));
  }

  // ═══════════════════════════════════════════════
  // VENDAS
  // ═══════════════════════════════════════════════

  function getSales() {
    try {
      const raw = localStorage.getItem(KEYS.SALES);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Erro ao ler vendas:', e);
      return [];
    }
  }

  function saveSales(sales) {
    localStorage.setItem(KEYS.SALES, JSON.stringify(sales));
  }

  function addSale(saleData) {
    const sales = getSales();
    const sale = {
      ...saleData,
      id: generateId(),
      date: new Date().toISOString(),
      cancelled: false,
    };
    sales.unshift(sale); // mais recente primeiro
    saveSales(sales);
    return sale;
  }

  function cancelSale(id) {
    const sales = getSales();
    const idx = sales.findIndex(s => s.id === id);
    if (idx === -1) return false;
    sales[idx] = { ...sales[idx], cancelled: true, cancelledAt: new Date().toISOString() };
    saveSales(sales);
    return true;
  }

  // ═══════════════════════════════════════════════
  // DADOS INICIAIS
  // ═══════════════════════════════════════════════

  function seedProducts() {
    if (getProducts().length > 0) return;

    const defaults = [
      { name: 'Coxinha',           price: 5.00,  category: 'Fritos',  emoji: '🍗' },
      { name: 'Esfiha',            price: 5.00,  category: 'Assados', emoji: '🫓' },
      { name: 'Pastel',            price: 6.00,  category: 'Fritos',  emoji: '🥟' },
      { name: 'Enroladinho',       price: 4.00,  category: 'Assados', emoji: '🌀' },
      { name: 'Bolinha de Queijo', price: 4.50,  category: 'Fritos',  emoji: '🧀' },
      { name: 'Pão de Queijo',     price: 3.50,  category: 'Assados', emoji: '🫔' },
      { name: 'Kibe',              price: 5.00,  category: 'Fritos',  emoji: '🥙' },
      { name: 'Empada',            price: 6.00,  category: 'Assados', emoji: '🥧' },
      { name: 'Coca-Cola Lata',    price: 7.00,  category: 'Bebidas', emoji: '🥤' },
      { name: 'Suco Natural',      price: 8.00,  category: 'Bebidas', emoji: '🧃' },
      { name: 'Água Mineral',      price: 3.00,  category: 'Bebidas', emoji: '💧' },
      { name: 'Brigadeiro',        price: 4.00,  category: 'Doces',   emoji: '🍫' },
    ];

    defaults.forEach(p => addProduct(p));
  }

  return {
    getProducts, addProduct, updateProduct, deleteProduct,
    getSales, addSale, cancelSale,
    seedProducts,
  };
})();
