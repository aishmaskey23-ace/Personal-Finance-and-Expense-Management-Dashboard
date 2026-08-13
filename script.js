// ========================================================
// ===== STATE =====
// ========================================================
// Single source of truth. All CRUD operations modify this array,
// then we save to localStorage and re-render.
let transactions = [];

// ========================================================
// ===== LOCALSTORAGE HELPERS =====
// ========================================================
function loadTransactions() {
  const stored = localStorage.getItem('transactions');
  transactions = stored ? JSON.parse(stored) : [];
}

function saveTransactions() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

function generateId() {
  return Date.now().toString();
}

// ========================================================
// ===== DOM REFERENCES =====
// ========================================================
const totalIncomeEl = document.getElementById('totalIncome');
const totalExpensesEl = document.getElementById('totalExpenses');
const currentBalanceEl = document.getElementById('currentBalance');
const monthlySpendingEl = document.getElementById('monthlySpending');
const transactionsListEl = document.getElementById('transactionsList');
const emptyStateEl = document.getElementById('emptyState');

const categoryListEl = document.getElementById('categoryList');
const categoryEmptyStateEl = document.getElementById('categoryEmptyState');

const searchInput = document.getElementById('searchInput');
const filterType = document.getElementById('filterType');
const filterCategory = document.getElementById('filterCategory');
const sortBy = document.getElementById('sortBy');

const modal = document.getElementById('transactionModal');
const modalTitle = document.getElementById('modalTitle');
const transactionForm = document.getElementById('transactionForm');
const addTransactionBtn = document.getElementById('addTransactionBtn');
const closeModalBtn = document.getElementById('closeModalBtn');

const transactionIdInput = document.getElementById('transactionId');
const typeInput = document.getElementById('typeInput');
const titleInput = document.getElementById('titleInput');
const amountInput = document.getElementById('amountInput');
const categoryInput = document.getElementById('categoryInput');
const dateInput = document.getElementById('dateInput');

const titleError = document.getElementById('titleError');
const amountError = document.getElementById('amountError');

const themeToggleBtn = document.getElementById('themeToggleBtn');

const convertAmount = document.getElementById('convertAmount');
const fromCurrency = document.getElementById('fromCurrency');
const toCurrency = document.getElementById('toCurrency');
const convertBtn = document.getElementById('convertBtn');
const conversionLoading = document.getElementById('conversionLoading');
const conversionResult = document.getElementById('conversionResult');
const conversionError = document.getElementById('conversionError');

// ========================================================
// ===== FORMAT HELPER =====
// ========================================================
function formatCurrency(amount) {
  return 'Rs. ' + Number(amount).toFixed(2);
}

// ========================================================
// ===== SUMMARY CALCULATIONS =====
// ========================================================
function calculateSummary() {
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = totalIncome - totalExpenses;

  const now = new Date();
  const monthlySpending = transactions
    .filter(t => {
      const tDate = new Date(t.date);
      return t.type === 'expense' &&
             tDate.getMonth() === now.getMonth() &&
             tDate.getFullYear() === now.getFullYear();
    })
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return { totalIncome, totalExpenses, balance, monthlySpending };
}

function renderSummary() {
  const { totalIncome, totalExpenses, balance, monthlySpending } = calculateSummary();
  totalIncomeEl.textContent = formatCurrency(totalIncome);
  totalExpensesEl.textContent = formatCurrency(totalExpenses);
  currentBalanceEl.textContent = formatCurrency(balance);
  monthlySpendingEl.textContent = formatCurrency(monthlySpending);
}

// ========================================================
// ===== CATEGORY BREAKDOWN (Chart.js pie chart + legend) =====
// ========================================================
const categoryChartCanvas = document.getElementById('categoryChart');
let categoryChartInstance = null; // holds the current Chart.js instance so we can destroy/redraw it

// Fixed color palette so each category keeps a consistent color across re-renders
// (matches the ledger design system's tokens)
const CATEGORY_COLORS = {
  food: '#B8892B',
  transport: '#0F9D6E',
  bills: '#E5533D',
  entertainment: '#6B4FA0',
  salary: '#1F6FEB',
  other: '#5B6B7C'
};

function getCategoryColor(category, index) {
  // Fallback palette for any category not in the fixed list above
  const fallbackPalette = ['#f97316', '#06b6d4', '#ec4899', '#84cc16', '#8b5cf6'];
  return CATEGORY_COLORS[category] || fallbackPalette[index % fallbackPalette.length];
}

function renderCategoryBreakdown() {
  const expenseTransactions = transactions.filter(t => t.type === 'expense');

  if (expenseTransactions.length === 0) {
    categoryListEl.innerHTML = '';
    categoryEmptyStateEl.hidden = false;
    if (categoryChartInstance) {
      categoryChartInstance.destroy();
      categoryChartInstance = null;
    }
    return;
  }
  categoryEmptyStateEl.hidden = true;

  // Group and total amounts by category
  const totals = expenseTransactions.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
    return acc;
  }, {});

  const categories = Object.keys(totals);
  const amounts = Object.values(totals);
  const colors = categories.map((cat, i) => getCategoryColor(cat, i));

  // --- Legend list (text totals, color-matched to chart slices) ---
  categoryListEl.innerHTML = '';
  categories.forEach((category, i) => {
    const item = document.createElement('div');
    item.className = 'category-item';
    item.innerHTML = `
      <span class="cat-name">
        <span class="cat-swatch" style="background-color:${colors[i]}"></span>
        ${category}
      </span>
      <span class="cat-amount">${formatCurrency(totals[category])}</span>
    `;
    categoryListEl.appendChild(item);
  });

  // --- Chart.js pie chart ---
  // Destroy the previous chart instance before drawing a new one,
  // otherwise Chart.js throws "canvas already in use" errors on re-render.
  if (categoryChartInstance) {
    categoryChartInstance.destroy();
  }

  categoryChartInstance = new Chart(categoryChartCanvas, {
    type: 'pie',
    data: {
      labels: categories.map(c => c.charAt(0).toUpperCase() + c.slice(1)),
      datasets: [{
        data: amounts,
        backgroundColor: colors,
        borderColor: getComputedStyle(document.body).getPropertyValue('--bg-secondary'),
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }, // we render our own legend list instead
        tooltip: {
          callbacks: {
            label: (context) => `${context.label}: ${formatCurrency(context.raw)}`
          }
        }
      }
    }
  });
}

// ========================================================
// ===== RENDER TRANSACTIONS LIST =====
// ========================================================
function renderTransactions(list = transactions) {
  transactionsListEl.innerHTML = '';

  if (list.length === 0) {
    emptyStateEl.hidden = false;
    return;
  }
  emptyStateEl.hidden = true;

  list.forEach(t => {
    const item = document.createElement('div');
    item.className = 'transaction-item';
    item.dataset.id = t.id;

    item.innerHTML = `
      <span class="title">${t.title}</span>
      <span class="category">${t.category}</span>
      <span class="amount amount-mono ${t.type}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}</span>
      <span class="date">${t.date}</span>
      <button class="edit-btn" data-id="${t.id}">Edit</button>
      <button class="delete-btn" data-id="${t.id}">Delete</button>
    `;

    transactionsListEl.appendChild(item);
  });
}

// ========================================================
// ===== FILTER + SEARCH + SORT (applied together) =====
// ========================================================
function getVisibleTransactions() {
  let result = [...transactions];

  // --- Search (by title) ---
  const query = searchInput.value.trim().toLowerCase();
  if (query !== '') {
    result = result.filter(t => t.title.toLowerCase().includes(query));
  }

  // --- Filter by type ---
  if (filterType.value !== 'all') {
    result = result.filter(t => t.type === filterType.value);
  }

  // --- Filter by category ---
  if (filterCategory.value !== 'all') {
    result = result.filter(t => t.category === filterCategory.value);
  }

  // --- Sort ---
  switch (sortBy.value) {
    case 'date-desc':
      result.sort((a, b) => new Date(b.date) - new Date(a.date));
      break;
    case 'date-asc':
      result.sort((a, b) => new Date(a.date) - new Date(b.date));
      break;
    case 'amount-desc':
      result.sort((a, b) => b.amount - a.amount);
      break;
    case 'amount-asc':
      result.sort((a, b) => a.amount - b.amount);
      break;
  }

  return result;
}

function refreshTransactionsView() {
  renderTransactions(getVisibleTransactions());
}

// Populate the "Filter by category" dropdown from categories actually in use
function populateCategoryFilter() {
  const categories = [...new Set(transactions.map(t => t.category))];
  const currentValue = filterCategory.value;

  filterCategory.innerHTML = '<option value="all">All Categories</option>';
  categories.forEach(cat => {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
    filterCategory.appendChild(option);
  });

  // Preserve the user's selection if it still exists
  if (categories.includes(currentValue)) {
    filterCategory.value = currentValue;
  }
}

// ========================================================
// ===== MASTER RENDER =====
// ========================================================
function render() {
  renderSummary();
  renderCategoryBreakdown();
  populateCategoryFilter();
  refreshTransactionsView();
}

// ========================================================
// ===== MODAL: ADD / EDIT =====
// ========================================================
function openAddModal() {
  modalTitle.textContent = 'Add Transaction';
  transactionForm.reset();
  transactionIdInput.value = '';
  clearErrors();
  modal.hidden = false;
}

function openEditModal(id) {
  const transaction = transactions.find(t => t.id === id);
  if (!transaction) return;

  modalTitle.textContent = 'Edit Transaction';
  transactionIdInput.value = transaction.id;
  typeInput.value = transaction.type;
  titleInput.value = transaction.title;
  amountInput.value = transaction.amount;
  categoryInput.value = transaction.category;
  dateInput.value = transaction.date;

  clearErrors();
  modal.hidden = false;
}

function closeModal() {
  modal.hidden = true;
  transactionForm.reset();
}

function clearErrors() {
  titleError.textContent = '';
  amountError.textContent = '';
}

function validateForm() {
  clearErrors();
  let isValid = true;

  if (titleInput.value.trim() === '') {
    titleError.textContent = 'Title is required.';
    isValid = false;
  }

  if (amountInput.value === '' || Number(amountInput.value) <= 0) {
    amountError.textContent = 'Enter an amount greater than 0.';
    isValid = false;
  }

  return isValid;
}

transactionForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  const id = transactionIdInput.value;

  const transactionData = {
    id: id || generateId(),
    type: typeInput.value,
    title: titleInput.value.trim(),
    amount: Number(amountInput.value),
    category: categoryInput.value,
    date: dateInput.value
  };

  if (id) {
    const index = transactions.findIndex(t => t.id === id);
    transactions[index] = transactionData;
  } else {
    transactions.unshift(transactionData);
  }

  saveTransactions();
  render();
  closeModal();
});

addTransactionBtn.addEventListener('click', openAddModal);
closeModalBtn.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

// ========================================================
// ===== EVENT DELEGATION: EDIT / DELETE BUTTONS =====
// ========================================================
// Edit/Delete buttons are created dynamically inside renderTransactions(),
// so we can't attach listeners directly to them. Instead we listen on
// the parent container (which always exists) and check what was clicked.
transactionsListEl.addEventListener('click', (e) => {
  const id = e.target.dataset.id;
  if (!id) return;

  if (e.target.classList.contains('edit-btn')) {
    openEditModal(id);
  }

  if (e.target.classList.contains('delete-btn')) {
    const confirmed = confirm('Delete this transaction?');
    if (!confirmed) return;

    transactions = transactions.filter(t => t.id !== id);
    saveTransactions();
    render();
  }
});

// ========================================================
// ===== SEARCH / FILTER / SORT LISTENERS =====
// ========================================================
searchInput.addEventListener('input', refreshTransactionsView);
filterType.addEventListener('change', refreshTransactionsView);
filterCategory.addEventListener('change', refreshTransactionsView);
sortBy.addEventListener('change', refreshTransactionsView);

// ========================================================
// ===== DARK / LIGHT MODE =====
// ========================================================
function loadTheme() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark');
    themeToggleBtn.textContent = '☀️';
  }
}

themeToggleBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  themeToggleBtn.textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');

  // Redraw the pie chart so its slice borders match the new background color
  renderCategoryBreakdown();
});

// ========================================================
// ===== CURRENCY CONVERTER (API integration) =====
// ========================================================
const EXCHANGE_API_BASE = 'https://api.exchangerate-api.com/v4/latest/';

// Common currencies to populate the dropdowns with.
// (The free API supports many more, but we don't need all of them.)
const CURRENCIES = ['NPR', 'USD', 'EUR', 'GBP', 'INR', 'AUD', 'JPY', 'CAD'];

// Map each currency to an ISO 3166-1 alpha-2 country code, used to fetch
// a real flag image from flagcdn.com. Emoji flags render inconsistently
// across operating systems (Windows shows letter codes instead of flags),
// so actual images are used instead for a consistent look everywhere.
const CURRENCY_COUNTRY = {
  NPR: 'np',
  USD: 'us',
  EUR: 'eu',
  GBP: 'gb',
  INR: 'in',
  AUD: 'au',
  JPY: 'jp',
  CAD: 'ca'
};

function flagUrl(currencyCode, size = 24) {
  const country = CURRENCY_COUNTRY[currencyCode];
  return `https://flagcdn.com/${size}x${Math.round(size * 0.75)}/${country}.png`;
}

const fromFlagEl = document.getElementById('fromFlag');
const toFlagEl = document.getElementById('toFlag');

function populateCurrencyDropdowns() {
  CURRENCIES.forEach(code => {
    const option1 = document.createElement('option');
    option1.value = code;
    option1.textContent = code; // native <select> options can't render images
    fromCurrency.appendChild(option1);

    const option2 = document.createElement('option');
    option2.value = code;
    option2.textContent = code;
    toCurrency.appendChild(option2);
  });

  fromCurrency.value = 'USD';
  toCurrency.value = 'NPR';

  updateFlagIndicators();
}

// Keeps the visible flag image (outside the dropdown) in sync with the
// current selection.
function updateFlagIndicators() {
  fromFlagEl.src = flagUrl(fromCurrency.value);
  fromFlagEl.alt = fromCurrency.value;
  toFlagEl.src = flagUrl(toCurrency.value);
  toFlagEl.alt = toCurrency.value;
}

fromCurrency.addEventListener('change', updateFlagIndicators);
toCurrency.addEventListener('change', updateFlagIndicators);

// Async/await + try/catch version (preferred style for this project)
async function convertCurrency() {
  const amount = Number(convertAmount.value);
  const from = fromCurrency.value;
  const to = toCurrency.value;

  // Reset states
  conversionError.textContent = '';
  conversionResult.textContent = '';

  // Basic validation before calling the API
  if (!amount || amount <= 0) {
    conversionError.textContent = 'Enter a valid amount to convert.';
    return;
  }

  conversionLoading.hidden = false;

  try {
    const response = await fetch(`${EXCHANGE_API_BASE}${from}`);

    if (!response.ok) {
      throw new Error('Exchange rate service unavailable.');
    }

    const data = await response.json();
    const rate = data.rates[to];

    if (!rate) {
      throw new Error(`Rate for ${to} not found.`);
    }

    const converted = (amount * rate).toFixed(2);
    conversionResult.textContent = `${amount} ${from} = ${converted} ${to}`;

  } catch (error) {
    // Covers network failure, bad response, missing rate, etc.
    conversionError.textContent = `Conversion failed: ${error.message}`;
  } finally {
    conversionLoading.hidden = true;
  }
}

convertBtn.addEventListener('click', convertCurrency);

// ========================================================
// ===== INIT =====
// ========================================================
document.addEventListener('DOMContentLoaded', () => {
  loadTransactions();
  loadTheme();
  populateCurrencyDropdowns();
  render();
});
