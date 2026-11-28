// HomeLedger store: the household's money, in one place.
//
// It starts from the seed in data.js, keeps every change in localStorage
// (with an in-memory fallback when storage is unavailable, so the site
// still works on a hosted page that blocks it), and computes every figure
// the pages show. No figure on any page is typed in by hand.

const Store = (function () {
  const KEY = 'homeledger-v1';
  const TODAY = '2026-11-28';
  const CURRENT_MONTH = '2026-11';

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function seedState() {
    const seed = HOMELEDGER_SEED;
    const budgets = {};
    seed.categories.forEach((c) => {
      budgets[c.key] = c.budget;
    });
    return {
      transactions: seed.transactions.map((t, i) => ({
        id: 't' + (i + 1),
        date: t[0],
        payee: t[1],
        category: t[2],
        amount: t[3],
        note: t[4] || '',
      })),
      budgets,
      goals: clone(seed.goals).map((g, i) => ({ id: 'g' + (i + 1), ...g })),
      bills: clone(seed.bills).map((b, i) => ({ id: 'b' + (i + 1), ...b })),
    };
  }

  let memory = null;

  function readStorage() {
    try {
      const raw = window.localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeStorage(state) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      memory = clone(state);
      return false;
    }
  }

  let state = readStorage() || seedState();
  if (!state.transactions || !state.budgets) state = seedState();

  const listeners = [];
  function save() {
    writeStorage(state);
    listeners.forEach((fn) => fn());
  }
  function onChange(fn) {
    listeners.push(fn);
  }

  function categories() {
    return HOMELEDGER_SEED.categories.map((c) => ({
      ...c,
      budget: state.budgets[c.key] == null ? c.budget : state.budgets[c.key],
    }));
  }

  function categoryByKey(key) {
    return categories().find((c) => c.key === key) || { key, label: key, budget: 0, color: '#8d8578' };
  }

  function months() {
    const seen = {};
    state.transactions.forEach((t) => {
      seen[t.date.slice(0, 7)] = true;
    });
    return Object.keys(seen).sort();
  }

  function monthLabel(month) {
    const [y, m] = month.split('-').map(Number);
    const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return names[m - 1] + ' ' + y;
  }

  function shortMonth(month) {
    return monthLabel(month).slice(0, 3);
  }

  function inMonth(t, month) {
    return t.date.slice(0, 7) === month;
  }

  // Money in for a month: every positive transaction.
  function monthIncome(month) {
    return state.transactions.filter((t) => inMonth(t, month) && t.amount > 0).reduce((s, t) => s + t.amount, 0);
  }

  // Money out for a month, not counting the savings transfer.
  function monthSpent(month) {
    return state.transactions
      .filter((t) => inMonth(t, month) && t.amount < 0 && t.category !== 'savings')
      .reduce((s, t) => s + -t.amount, 0);
  }

  // Money moved to savings for a month.
  function monthSaved(month) {
    return state.transactions
      .filter((t) => inMonth(t, month) && t.category === 'savings')
      .reduce((s, t) => s + -t.amount, 0);
  }

  function monthSummary(month) {
    const income = monthIncome(month);
    const spent = monthSpent(month);
    const saved = monthSaved(month);
    return {
      month,
      income,
      spent,
      saved,
      left: income - spent - saved,
      budgeted: categories().reduce((s, c) => s + c.budget, 0),
    };
  }

  function categorySpent(month) {
    const out = {};
    categories().forEach((c) => {
      out[c.key] = 0;
    });
    state.transactions.forEach((t) => {
      if (inMonth(t, month) && t.amount < 0 && out[t.category] != null) out[t.category] += -t.amount;
    });
    return out;
  }

  function sixMonths() {
    return months().map((m) => {
      const s = monthSummary(m);
      return { month: m, label: shortMonth(m), income: s.income, spent: s.spent, saved: s.saved };
    });
  }

  function transactionsFor(month, category, query) {
    const q = (query || '').trim().toLowerCase();
    return state.transactions
      .filter((t) => (!month || inMonth(t, month)) && (!category || t.category === category) && (!q || (t.payee + ' ' + t.note).toLowerCase().includes(q)))
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }

  function nextId(prefix) {
    let n = 0;
    state.transactions.forEach((t) => {
      const m = /^t(\d+)$/.exec(t.id);
      if (m) n = Math.max(n, Number(m[1]));
    });
    return prefix + (n + 1);
  }

  function addTransaction(t) {
    const amount = Number(t.amount);
    if (!t.date || !t.payee || !t.category || !Number.isFinite(amount) || amount === 0) return null;
    const row = { id: nextId('t'), date: t.date, payee: t.payee.trim(), category: t.category, amount, note: (t.note || '').trim() };
    state.transactions.push(row);
    save();
    return row;
  }

  function updateTransaction(id, patch) {
    const row = state.transactions.find((t) => t.id === id);
    if (!row) return false;
    if (patch.date) row.date = patch.date;
    if (patch.payee) row.payee = patch.payee.trim();
    if (patch.category) row.category = patch.category;
    if (patch.amount != null && Number.isFinite(Number(patch.amount)) && Number(patch.amount) !== 0) row.amount = Number(patch.amount);
    if (patch.note != null) row.note = patch.note.trim();
    save();
    return true;
  }

  function deleteTransaction(id) {
    const before = state.transactions.length;
    state.transactions = state.transactions.filter((t) => t.id !== id);
    if (state.transactions.length !== before) save();
    return state.transactions.length !== before;
  }

  function setBudget(key, amount) {
    const v = Math.max(0, Math.round(Number(amount) || 0));
    state.budgets[key] = v;
    save();
    return v;
  }

  function addToGoal(id, amount) {
    const goal = state.goals.find((g) => g.id === id);
    if (!goal) return false;
    const v = Number(amount);
    if (!Number.isFinite(v) || v <= 0) return false;
    goal.saved = Math.min(goal.target, Math.round((goal.saved + v) * 100) / 100);
    save();
    return true;
  }

  function createGoal(name, target) {
    const n = (name || '').trim();
    const t = Math.round(Number(target) || 0);
    if (!n || t <= 0) return null;
    const goal = { id: 'g' + Date.now().toString(36), name: n, target: t, saved: 0, note: 'Started ' + TODAY + '.' };
    state.goals.push(goal);
    save();
    return goal;
  }

  function toggleBill(id) {
    const bill = state.bills.find((b) => b.id === id);
    if (!bill) return false;
    bill.paid = !bill.paid;
    save();
    return true;
  }

  function resetAll() {
    state = seedState();
    save();
  }

  function billsTotal() {
    return state.bills.reduce((s, b) => s + b.amount, 0);
  }

  function nextBill() {
    const todayDay = Number(TODAY.slice(8, 10));
    const unpaid = state.bills.filter((b) => !b.paid);
    unpaid.sort((a, b) => a.day - b.day);
    return unpaid[0] || null;
  }

  function daysUntilBill(bill) {
    return bill.day - Number(TODAY.slice(8, 10));
  }

  // Short plain-language notes computed from the month's figures.
  function insights(month) {
    const s = monthSummary(month);
    const spent = categorySpent(month);
    const notes = [];
    const over = categories()
      .filter((c) => c.key !== 'savings' && spent[c.key] > c.budget)
      .sort((a, b) => spent[b.key] - b.budget - (spent[a.key] - a.budget));
    if (over.length) {
      const c = over[0];
      notes.push({
        tone: 'warn',
        text: c.label + ' is $' + Math.round(spent[c.key] - c.budget) + ' over budget this month (' + money(spent[c.key]) + ' spent of ' + money(c.budget) + ').',
      });
    }
    const under = categories()
      .filter((c) => c.key !== 'savings' && spent[c.key] < c.budget * 0.6 && spent[c.key] > 0)
      .sort((a, b) => spent[a.key] / a.budget - spent[b.key] / b.budget);
    if (under.length) {
      const c = under[0];
      notes.push({
        tone: 'good',
        text: c.label + ' is well under budget — only ' + Math.round((spent[c.key] / c.budget) * 100) + '% of ' + money(c.budget) + ' used, with three days left in the month.',
      });
    }
    if (s.saved > 0) {
      notes.push({
        tone: 'good',
        text: 'Savings are on track: ' + money(s.saved) + ' moved to savings this month, ' + Math.round((s.saved / s.income) * 100) + '% of take-home pay.',
      });
    }
    const daily = s.left / 3;
    notes.push({
      tone: 'info',
      text: 'With ' + money(s.left) + ' left and 3 days to go, the household can spend about ' + money(daily) + ' a day and still end the month even.',
    });
    return notes;
  }

  function money(n) {
    const v = Math.round(n * 100) / 100;
    return '$' + v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }

  function moneySigned(n) {
    return (n < 0 ? '−$' : '+$') + Math.abs(Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  return {
    TODAY,
    CURRENT_MONTH,
    onChange,
    categories,
    categoryByKey,
    months,
    monthLabel,
    shortMonth,
    monthSummary,
    categorySpent,
    sixMonths,
    transactionsFor,
    goals: () => state.goals,
    bills: () => state.bills,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setBudget,
    addToGoal,
    createGoal,
    toggleBill,
    resetAll,
    billsTotal,
    nextBill,
    daysUntilBill,
    insights,
    money,
    moneySigned,
  };
})();
