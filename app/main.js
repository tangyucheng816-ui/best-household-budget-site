// HomeLedger main: the router and the wiring.
//
// Routes (all reached by a link in the header, and each with its own page):
//   #/                overview for a month
//   #/transactions    every transaction, with filters and an add form
//   #/budgets         one budget per category, editable
//   #/goals           savings goals, with add-money and new-goal forms
//   #/bills           recurring bills, markable paid
//
// The page is re-rendered from the store on every change, so the figures
// on screen always match the data. window.__shotReady is false while a
// page renders and true once it is on screen, so a screenshot script
// knows when to capture.

(function () {
  'use strict';

  const app = document.getElementById('app');
  const state = {
    month: Store.CURRENT_MONTH,
    txMonth: Store.CURRENT_MONTH,
    txCategory: '',
    txQuery: '',
    editId: null,
  };

  const titles = {
    '': 'HomeLedger — the household budget',
    transactions: 'Transactions | HomeLedger',
    budgets: 'Budgets | HomeLedger',
    goals: 'Savings goals | HomeLedger',
    bills: 'Bills | HomeLedger',
  };

  function route() {
    const hash = window.location.hash || '#/';
    const parts = hash.replace(/^#\/?/, '').split('/');
    return parts[0] || '';
  }

  function render() {
    window.__shotReady = false;
    const r = route();
    document.title = titles[r] || titles[''];
    document.querySelectorAll('nav a').forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === '#/' + r || (r === '' && a.getAttribute('href') === '#/'));
    });
    if (r === 'transactions') {
      app.innerHTML = Views.transactions(state.txMonth, state.txCategory, state.txQuery, state.editId);
    } else if (r === 'budgets') {
      app.innerHTML = Views.budgets(state.month);
    } else if (r === 'goals') {
      app.innerHTML = Views.goals();
    } else if (r === 'bills') {
      app.innerHTML = Views.bills();
    } else if (r === '') {
      app.innerHTML = Views.overview(state.month);
    } else {
      app.innerHTML = Views.notFound();
    }
    window.scrollTo(0, 0);
    window.__shotReady = true;
  }

  function formValues(form) {
    const out = {};
    new FormData(form).forEach((v, k) => {
      out[k] = typeof v === 'string' ? v : '';
    });
    return out;
  }

  document.body.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.getAttribute('data-action');
    const id = el.getAttribute('data-id');

    if (action === 'edit-tx' && id) {
      state.editId = id;
      render();
      const form = document.getElementById('tx-form');
      if (form) form.scrollIntoView({ block: 'start' });
    } else if (action === 'delete-tx' && id) {
      if (Store.deleteTransaction(id)) {
        if (state.editId === id) state.editId = null;
        render();
      }
    } else if (action === 'cancel-edit') {
      state.editId = null;
      render();
    } else if (action === 'toggle-bill' && id) {
      Store.toggleBill(id);
    } else if (action === 'reset-demo') {
      Store.resetAll();
      state.editId = null;
      render();
    }
  });

  document.body.addEventListener('submit', (event) => {
    const form = event.target.closest('form[data-action]');
    if (!form) return;
    event.preventDefault();
    const action = form.getAttribute('data-action');
    const v = formValues(form);

    if (action === 'save-tx') {
      const patch = { date: v.date, payee: v.payee, category: v.category, amount: v.amount, note: v.note };
      if (v.id) {
        Store.updateTransaction(v.id, patch);
      } else {
        Store.addTransaction(patch);
      }
      state.editId = null;
      render();
    } else if (action === 'set-budget') {
      Store.setBudget(form.getAttribute('data-category'), v.budget);
      render();
    } else if (action === 'add-goal') {
      Store.addToGoal(form.getAttribute('data-id'), v.amount);
      render();
    } else if (action === 'create-goal') {
      if (Store.createGoal(v.name, v.target)) {
        form.reset();
        render();
      }
    }
  });

  document.body.addEventListener('change', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.getAttribute('data-action');
    if (action === 'pick-month') {
      state.month = el.value;
      render();
    } else if (action === 'tx-filter') {
      if (el.id === 'tx-month') state.txMonth = el.value;
      if (el.id === 'tx-category') state.txCategory = el.value;
      render();
    }
  });

  document.body.addEventListener('input', (event) => {
    const el = event.target.closest('[data-action="tx-search"]');
    if (!el) return;
    state.txQuery = el.value;
    const pos = el.selectionStart;
    render();
    const again = document.getElementById('tx-query');
    if (again) {
      again.focus();
      again.setSelectionRange(pos, pos);
    }
  });

  window.addEventListener('hashchange', () => {
    state.editId = null;
    render();
  });

  Store.onChange(render);
  render();
})();
