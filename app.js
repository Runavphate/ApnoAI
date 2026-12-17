const searchInput = document.querySelector('#transaction-search');
const transactionList = document.querySelector('#transaction-list');
const emptyState = document.querySelector('#empty-state');
const filterButton = document.querySelector('#filter-button');
const allSearchInput = document.querySelector('#all-transaction-search');
const allTransactionList = document.querySelector('#all-transaction-list');
const allEmptyState = document.querySelector('#all-empty-state');
const allFilterButton = document.querySelector('#all-filter-button');
const dialog = document.querySelector('#transaction-dialog');
const transactionForm = document.querySelector('#transaction-form');
const goalDialog = document.querySelector('#goal-dialog');
const goalForm = document.querySelector('#goal-form');
const sidebar = document.querySelector('#sidebar');
const menuButton = document.querySelector('#menu-button');
const themeToggle = document.querySelector('#theme-toggle');
const themeIcon = themeToggle.querySelector('.theme-icon');
const themeLabel = themeToggle.querySelector('.theme-label');
const themeColor = document.querySelector('meta[name="theme-color"]');
const pageNames = {
  overview: 'Overview',
  transactions: 'Transactions',
  budgets: 'Budgets',
  goals: 'Savings goals',
};

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeIcon.textContent = isDark ? '☀' : '☾';
  themeLabel.textContent = isDark ? 'Light' : 'Dark';
  themeColor.setAttribute('content', isDark ? '#171b18' : '#f6f5f0');
}

const savedTheme = localStorage.getItem('fieldnote-theme');
const preferredTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
applyTheme(savedTheme || preferredTheme);

themeToggle.addEventListener('click', () => {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('fieldnote-theme', nextTheme);
  applyTheme(nextTheme);
});

function showCurrentView() {
  const requestedPage = window.location.hash.slice(1);
  const currentPage = pageNames[requestedPage] ? requestedPage : 'overview';

  Object.keys(pageNames).forEach((page) => {
    document.querySelector(`#${page}`).hidden = page !== currentPage;
  });
  sidebar.querySelectorAll('.nav-link').forEach((link) => {
    const isCurrent = link.hash === `#${currentPage}`;
    link.classList.toggle('active', isCurrent);
    if (isCurrent) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('.breadcrumb strong').textContent = pageNames[currentPage];
  document.title = `Fieldnote — ${pageNames[currentPage]}`;
  sidebar.classList.remove('is-open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open navigation');
  window.scrollTo(0, 0);
}

function filterTransactionList(list, input, button, emptyMessage) {
  const query = input.value.trim().toLowerCase();
  const onlyIncome = button.getAttribute('aria-pressed') === 'true';
  const rows = [...list.querySelectorAll('.transaction-row')];
  let visibleCount = 0;

  rows.forEach((row) => {
    const matchesText = row.dataset.search.includes(query);
    const matchesType = !onlyIncome || row.querySelector('.transaction-amount').classList.contains('income');
    row.hidden = !matchesText || !matchesType;
    if (!row.hidden) visibleCount += 1;
  });

  list.querySelectorAll('.transaction-date').forEach((date) => {
    const groupedRows = [];
    for (let sibling = date.nextElementSibling; sibling && !sibling.classList.contains('transaction-date'); sibling = sibling.nextElementSibling) {
      groupedRows.push(sibling);
    }
    date.hidden = !groupedRows.some((row) => !row.hidden);
  });
  emptyMessage.hidden = visibleCount > 0;
}

function filterAllTransactions() {
  filterTransactionList(transactionList, searchInput, filterButton, emptyState);
  filterTransactionList(allTransactionList, allSearchInput, allFilterButton, allEmptyState);
}

searchInput.addEventListener('input', filterAllTransactions);
allSearchInput.addEventListener('input', filterAllTransactions);
[filterButton, allFilterButton].forEach((button) => {
  button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
    filterAllTransactions();
  });
});

document.querySelectorAll('#add-transaction, [data-open-transaction]').forEach((button) => {
  button.addEventListener('click', () => dialog.showModal());
});
document.querySelector('#dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});

transactionForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!transactionForm.reportValidity()) return;

  const formData = new FormData(transactionForm);
  const name = formData.get('name').trim();
  const amount = Number(formData.get('amount'));
  const type = formData.get('type');
  const category = formData.get('category');
  const row = document.createElement('div');
  const safeName = name.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
  row.className = 'transaction-row';
  row.dataset.search = `${safeName} ${category.toLowerCase()}`;

  const icon = document.createElement('span');
  icon.className = `merchant-icon ${type === 'income' ? 'salary-icon' : 'grocery-icon'}`;
  icon.textContent = type === 'income' ? '↙' : '✳';
  const info = document.createElement('div');
  info.className = 'transaction-info';
  const title = document.createElement('strong');
  title.textContent = name;
  const details = document.createElement('span');
  details.textContent = `${category} · Just now`;
  info.append(title, details);

  const account = document.createElement('div');
  account.className = 'transaction-account';
  account.textContent = 'Everyday';
  const value = document.createElement('strong');
  value.className = `transaction-amount ${type}`;
  value.textContent = `${type === 'income' ? '+' : '−'}$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  row.append(icon, info, account, value);

  [transactionList, allTransactionList].forEach((list) => {
    const firstDate = list.querySelector('.transaction-date');
    firstDate.after(row.cloneNode(true));
  });
  transactionForm.reset();
  dialog.close();
  filterAllTransactions();
});

document.querySelector('#period-select').addEventListener('change', (event) => {
  const period = event.target.value;
  const labels = {
    week: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
    month: ['OCT 1', 'OCT 7', 'OCT 14', 'OCT 21', 'OCT 28'],
    year: ['JAN', 'APR', 'JUL', 'OCT', 'DEC'],
  };
  document.querySelector('#chart-labels').innerHTML = labels[period].map((label) => `<span>${label}</span>`).join('');
  document.querySelector('.cashflow-chart').setAttribute('aria-label', `Income and spending chart for ${period === 'week' ? 'this week' : period === 'year' ? 'this year' : 'October'}`);
});

menuButton.addEventListener('click', () => {
  const isOpen = sidebar.classList.toggle('is-open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
});

document.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', () => sidebar.classList.remove('is-open'));
});
window.addEventListener('hashchange', showCurrentView);
showCurrentView();

document.querySelector('#add-goal').addEventListener('click', () => goalDialog.showModal());
document.querySelector('#goal-dialog-close').addEventListener('click', () => goalDialog.close());
goalDialog.addEventListener('click', (event) => {
  if (event.target === goalDialog) goalDialog.close();
});

goalForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!goalForm.reportValidity()) return;

  const formData = new FormData(goalForm);
  const name = formData.get('name').trim();
  const amount = Number(formData.get('amount'));
  const card = document.createElement('article');
  card.className = 'card goal-detail-card';

  const top = document.createElement('div');
  top.className = 'goal-detail-top';
  const icon = document.createElement('span');
  icon.className = 'goal-icon';
  icon.textContent = '✳';
  const status = document.createElement('span');
  status.className = 'goal-status';
  status.textContent = 'JUST STARTED';
  top.append(icon, status);

  const heading = document.createElement('h2');
  heading.textContent = name;
  const description = document.createElement('p');
  description.textContent = 'A new thing to look forward to.';
  const amountLine = document.createElement('div');
  amountLine.className = 'goal-detail-amount';
  const saved = document.createElement('strong');
  saved.textContent = '$0';
  const target = document.createElement('span');
  target.textContent = `of $${amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  const progress = document.createElement('b');
  progress.textContent = '0%';
  amountLine.append(saved, target, progress);
  const meter = document.createElement('div');
  meter.className = 'goal-progress';
  meter.setAttribute('aria-label', '0 percent saved');
  const fill = document.createElement('span');
  meter.append(fill);
  const footer = document.createElement('div');
  footer.className = 'goal-footer';
  const pace = document.createElement('span');
  pace.textContent = 'Whenever you’re ready';
  footer.append(pace);
  card.append(top, heading, description, amountLine, meter, footer);
  document.querySelector('.goals-grid').prepend(card);

  const goalCards = [...document.querySelectorAll('.goal-detail-card')];
  const totalTarget = goalCards.reduce((sum, goal) => {
    const targetText = goal.querySelector('.goal-detail-amount span').textContent.replace(/[^\d.]/g, '');
    return sum + Number(targetText);
  }, 0);
  document.querySelector('.goals-summary strong small').textContent = `of $${totalTarget.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

  goalForm.reset();
  goalDialog.close();
});
