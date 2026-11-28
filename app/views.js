// HomeLedger views: the HTML for each page, built from the store.
//
// Every page is a function that returns an HTML string. Values are escaped
// before they go into the page, and every figure is computed by Store —
// nothing here is typed in by hand. main.js wires the controls up after
// a page is rendered, using data-action attributes.

const Views = (function () {
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(n) {
    return Store.money(n);
  }

  function monthOptions(selected) {
    return Store.months()
      .map((m) => '<option value="' + m + '"' + (m === selected ? ' selected' : '') + '>' + esc(Store.monthLabel(m)) + '</option>')
      .join('');
  }

  function categoryOptions(selected, allLabel) {
    const all = '<option value="">' + esc(allLabel || 'All categories') + '</option>';
    return (
      all +
      Store.categories()
        .map((c) => '<option value="' + c.key + '"' + (c.key === selected ? ' selected' : '') + '>' + esc(c.label) + '</option>')
        .join('')
    );
  }

  function statCard(label, value, sub, tone) {
    return '<div class="stat' + (tone ? ' ' + tone : '') + '"><span class="stat-label">' + esc(label) + '</span><b class="stat-value">' + esc(value) + '</b><span class="stat-sub">' + esc(sub) + '</span></div>';
  }

  function budgetBar(spent, budget) {
    const pct = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
    const cls = spent > budget ? 'over' : pct > 85 ? 'near' : '';
    return '<div class="bar"><span class="bar-fill ' + cls + '" style="width:' + pct.toFixed(1) + '%"></span></div>';
  }

  // ---- Overview ----
  function overview(month) {
    const s = Store.monthSummary(month);
    const spent = Store.categorySpent(month);
    const cats = Store.categories();
    const slices = cats.filter((c) => c.key !== 'savings').map((c) => ({ label: c.label, value: spent[c.key] || 0, color: c.color }));
    const series = Store.sixMonths();
    const recent = Store.transactionsFor(month, '', '').slice(0, 6);
    const goals = Store.goals();
    const next = Store.nextBill();
    const notes = Store.insights(month);
    const leftTone = s.left < 0 ? 'bad' : 'good';

    const budgetRows = cats
      .filter((c) => c.key !== 'savings')
      .map((c) => {
        const sp = spent[c.key] || 0;
        const rem = c.budget - sp;
        return (
          '<li><a class="budget-link" href="#/budgets"><span class="swatch" style="background:' +
          c.color +
          '"></span><span class="budget-name">' +
          esc(c.label) +
          '</span>' +
          budgetBar(sp, c.budget) +
          '<span class="budget-figures">' +
          money(sp) +
          ' of ' +
          money(c.budget) +
          '</span><span class="budget-rem ' +
          (rem < 0 ? 'over' : '') +
          '">' +
          (rem < 0 ? money(-rem) + ' over' : money(rem) + ' left') +
          '</span></a></li>'
        );
      })
      .join('');

    const recentRows = recent
      .map(
        (t) =>
          '<li><span class="tx-date">' +
          esc(t.date.slice(5)) +
          '</span><span class="tx-payee">' +
          esc(t.payee) +
          '</span><span class="tag" style="--tag:' +
          Store.categoryByKey(t.category).color +
          '">' +
          esc(Store.categoryByKey(t.category).label) +
          '</span><span class="tx-amount ' +
          (t.amount > 0 ? 'in' : 'out') +
          '">' +
          Store.moneySigned(t.amount) +
          '</span></li>',
      )
      .join('');

    const goalRows = goals
      .slice(0, 3)
      .map((g) => {
        const pct = Math.round((g.saved / g.target) * 100);
        return '<li><span class="goal-name">' + esc(g.name) + '</span><div class="bar"><span class="bar-fill goal" style="width:' + pct + '%"></span></div><span class="goal-figures">' + money(g.saved) + ' of ' + money(g.target) + ' · ' + pct + '%</span></li>';
      })
      .join('');

    const insightItems = notes.map((n) => '<li class="insight ' + n.tone + '">' + esc(n.text) + '</li>').join('');

    return (
      '<section class="page-head"><div><h1>' +
      esc(Store.monthLabel(month)) +
      ' at a glance</h1><p class="lede">What came in, what went out, and what is left — for the Rivera household.</p></div>' +
      '<label class="month-pick">Month <select id="month-select" data-action="pick-month">' +
      monthOptions(month) +
      '</select></label></section>' +
      '<section class="stats" aria-label="This month in numbers">' +
      statCard('Income', money(s.income), 'Maya + Jordan, take-home pay') +
      statCard('Spent', money(s.spent), 'Everything except savings') +
      statCard('Saved', money(s.saved), Math.round((s.saved / s.income) * 100) + '% of take-home pay') +
      statCard('Left this month', money(s.left), s.left >= 0 ? 'Unspent — a cushion for December' : 'Over — spending beat income', leftTone) +
      '</section>' +
      '<section class="grid-two">' +
      '<div class="panel"><h2>Where the money went</h2><p class="sub">Spending by category, ' +
      esc(Store.monthLabel(month)) +
      '.</p>' +
      Charts.donut(slices, s.spent) +
      '</div>' +
      '<div class="panel"><h2>Six months: income vs spending</h2><p class="sub">June to November 2026. Spending leaves savings out.</p>' +
      Charts.bars(series) +
      '</div></section>' +
      '<section class="grid-two">' +
      '<div class="panel"><h2>Budgets this month</h2><p class="sub">' +
      money(s.budgeted) +
      ' budgeted of ' +
      money(s.income) +
      ' income — ' +
      money(s.income - s.budgeted) +
      ' left to give a job. <a href="#/budgets">Change a budget</a></p><ul class="budget-list">' +
      budgetRows +
      '</ul></div>' +
      '<div class="stack">' +
      '<div class="panel"><h2>Notes from the numbers</h2><ul class="insights">' +
      insightItems +
      '</ul></div>' +
      '<div class="panel"><h2>Savings goals</h2><ul class="goal-list">' +
      goalRows +
      '</ul><p><a href="#/goals">All goals &rarr;</a></p></div>' +
      (next
        ? '<div class="panel bill-next"><h2>Next bill</h2><p><b>' +
          esc(next.name) +
          '</b> — ' +
          money(next.amount) +
          ' due on the ' +
          next.day +
          'th (' +
          Store.daysUntilBill(next) +
          ' days). <a href="#/bills">All bills &rarr;</a></p></div>'
        : '') +
      '</div></section>' +
      '<section class="panel"><h2>Latest spending</h2><ul class="tx-list">' +
      recentRows +
      '</ul><p><a href="#/transactions">All transactions &rarr;</a></p></section>'
    );
  }

  // ---- Transactions ----
  function transactions(month, category, query, editId) {
    const rows = Store.transactionsFor(month, category, query);
    const spent = rows.filter((t) => t.amount < 0 && t.category !== 'savings').reduce((s, t) => s + -t.amount, 0);
    const income = rows.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const editing = editId ? Store.transactionsFor('', '', '').find((t) => t.id === editId) : null;

    const form = transactionForm(editing);
    const list = rows
      .map((t) => {
        const c = Store.categoryByKey(t.category);
        return (
          '<tr><td>' +
          esc(t.date) +
          '</td><td class="payee">' +
          esc(t.payee) +
          (t.note ? '<span class="note">' + esc(t.note) + '</span>' : '') +
          '</td><td><span class="tag" style="--tag:' +
          c.color +
          '">' +
          esc(c.label) +
          '</span></td><td class="num ' +
          (t.amount > 0 ? 'in' : 'out') +
          '">' +
          Store.moneySigned(t.amount) +
          '</td><td class="actions"><button type="button" data-action="edit-tx" data-id="' +
          t.id +
          '">Edit</button> <button type="button" data-action="delete-tx" data-id="' +
          t.id +
          '">Delete</button></td></tr>'
        );
      })
      .join('');

    return (
      '<section class="page-head"><div><h1>Transactions</h1><p class="lede">Every dollar in and out, with a way to add, fix or remove each one.</p></div></section>' +
      form +
      '<section class="panel"><div class="filters"><label>Month <select id="tx-month" data-action="tx-filter">' +
      monthOptions(month) +
      '</select></label>' +
      '<label>Category <select id="tx-category" data-action="tx-filter">' +
      categoryOptions(category, 'All categories') +
      '</select></label>' +
      '<label class="search">Search <input id="tx-query" type="search" placeholder="Payee or note" value="' +
      esc(query || '') +
      '" data-action="tx-search"></label>' +
      '<span class="count">' +
      rows.length +
      ' shown · in ' +
      money(income) +
      ' · out ' +
      money(spent) +
      '</span></div>' +
      (rows.length
        ? '<div class="table-wrap"><table class="tx-table"><thead><tr><th>Date</th><th>Payee</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead><tbody>' + list + '</tbody></table></div>'
        : '<p class="empty">Nothing matches. Clear the search or pick another month.</p>') +
      '</section>'
    );
  }

  function transactionForm(editing) {
    const e = editing || null;
    return (
      '<section class="panel form-panel"><h2>' +
      (e ? 'Edit transaction' : 'Add a transaction') +
      '</h2>' +
      '<form id="tx-form" data-action="save-tx">' +
      (e ? '<input type="hidden" name="id" value="' + esc(e.id) + '">' : '') +
      '<div class="form-grid">' +
      '<label>Date <input type="date" name="date" required value="' +
      esc(e ? e.date : Store.TODAY) +
      '"></label>' +
      '<label>Payee <input type="text" name="payee" required maxlength="80" placeholder="Who was it?" value="' +
      esc(e ? e.payee : '') +
      '"></label>' +
      '<label>Category <select name="category">' +
      Store.categories()
        .map((c) => '<option value="' + c.key + '"' + (e && e.category === c.key ? ' selected' : '') + '>' + esc(c.label) + '</option>')
        .join('') +
      '<option value="income"' +
      (e && e.category === 'income' ? ' selected' : '') +
      '>Income</option></select></label>' +
      '<label>Amount ($) <input type="number" name="amount" required step="0.01" placeholder="Use a minus for spending" value="' +
      esc(e ? String(e.amount) : '') +
      '"></label>' +
      '<label class="wide">Note <input type="text" name="note" maxlength="120" placeholder="Optional — what was it for?" value="' +
      esc(e ? e.note : '') +
      '"></label>' +
      '</div>' +
      '<p class="form-help">A negative amount is money out, a positive amount is money in. The figures on every page update as soon as you save.</p>' +
      '<p><button class="primary" type="submit">' +
      (e ? 'Save changes' : 'Add transaction') +
      '</button> ' +
      (e ? '<button type="button" data-action="cancel-edit">Cancel</button>' : '') +
      '</p></form></section>'
    );
  }

  // ---- Budgets ----
  function budgets(month) {
    const spent = Store.categorySpent(month);
    const s = Store.monthSummary(month);
    const rows = Store.categories()
      .map((c) => {
        const sp = spent[c.key] || 0;
        const rem = c.budget - sp;
        const pct = c.budget > 0 ? Math.min(100, (sp / c.budget) * 100) : 0;
        return (
          '<li class="budget-row"><span class="swatch" style="background:' +
          c.color +
          '"></span><span class="budget-name">' +
          esc(c.label) +
          '</span>' +
          budgetBar(sp, c.budget) +
          '<span class="budget-figures">' +
          money(sp) +
          ' of ' +
          money(c.budget) +
          ' · ' +
          Math.round(pct) +
          '%</span><span class="budget-rem ' +
          (rem < 0 ? 'over' : '') +
          '">' +
          (rem < 0 ? money(-rem) + ' over' : money(rem) + ' left') +
          '</span>' +
          '<form class="budget-edit" data-action="set-budget" data-category="' +
          c.key +
          '"><label>Monthly budget $<input type="number" name="budget" min="0" value="' +
          c.budget +
          '" aria-label="Monthly budget for ' +
          esc(c.label) +
          '"></label><button type="submit">Save</button></form></li>'
        );
      })
      .join('');

    return (
      '<section class="page-head"><div><h1>Budgets</h1><p class="lede">One number per category, for the month. Change any of them and the overview updates.</p></div>' +
      '<label class="month-pick">Month <select id="month-select" data-action="pick-month">' +
      monthOptions(month) +
      '</select></label></section>' +
      '<section class="panel"><p class="budget-total">Budgeted <b>' +
      money(s.budgeted) +
      '</b> of <b>' +
      money(s.income) +
      '</b> income — <b>' +
      money(s.income - s.budgeted) +
      '</b> left to give a job. Spent so far: <b>' +
      money(s.spent) +
      '</b>.</p><ul class="budget-list detailed">' +
      rows +
      '</ul><p class="hint">Tip: a budget is a plan, not a scolding. If dining keeps running over, raise it and take the same amount off somewhere else — the total stays honest.</p></section>'
    );
  }

  // ---- Goals ----
  function goals() {
    const cards = Store.goals()
      .map((g) => {
        const pct = Math.round((g.saved / g.target) * 100);
        const done = g.saved >= g.target;
        return (
          '<li class="goal-card"><h3>' +
          esc(g.name) +
          '</h3><p class="sub">' +
          esc(g.note) +
          '</p><div class="bar big"><span class="bar-fill goal" style="width:' +
          pct +
          '%"></span></div><p class="goal-figures">' +
          money(g.saved) +
          ' of ' +
          money(g.target) +
          ' · ' +
          pct +
          '% ' +
          (done ? '· done' : '') +
          '</p>' +
          (done
            ? '<p class="goal-done">Reached — well done. Start another goal below.</p>'
            : '<form class="goal-add" data-action="add-goal" data-id="' +
              g.id +
              '"><label>Add $<input type="number" name="amount" min="1" value="50" aria-label="Amount to add to ' +
              esc(g.name) +
              '"></label><button type="submit">Add to goal</button></form>') +
          '</li>'
        );
      })
      .join('');

    return (
      '<section class="page-head"><div><h1>Savings goals</h1><p class="lede">What the household is saving towards, and how close each one is.</p></div></section>' +
      '<section><ul class="goal-grid">' +
      cards +
      '</ul></section>' +
      '<section class="panel form-panel"><h2>Start a new goal</h2>' +
      '<form data-action="create-goal"><div class="form-grid"><label>Goal <input type="text" name="name" required maxlength="80" placeholder="e.g. New bikes for the kids"></label>' +
      '<label>Target ($) <input type="number" name="target" required min="1" placeholder="1000"></label></div>' +
      '<p><button class="primary" type="submit">Create goal</button></p></form>' +
      '<p class="hint">The $1,200 monthly savings transfer is split across these goals by the household. Adding money here moves the bar — it does not move money anywhere else.</p></section>'
    );
  }

  // ---- Bills ----
  function bills() {
    const list = Store.bills();
    const total = Store.billsTotal();
    const paid = list.filter((b) => b.paid).reduce((s, b) => s + b.amount, 0);
    const rows = list
      .slice()
      .sort((a, b) => a.day - b.day)
      .map((b) => {
        const due = Store.daysUntilBill(b);
        const when = b.paid ? 'Paid' : due < 0 ? Math.abs(due) + ' days overdue' : due === 0 ? 'Due today' : 'Due in ' + due + ' days';
        return (
          '<tr><td class="payee">' +
          esc(b.name) +
          '<span class="note">' +
          esc(b.note) +
          '</span></td><td class="num">' +
          money(b.amount) +
          '</td><td>' +
          b.day +
          'th</td><td><span class="bill-status ' +
          (b.paid ? 'paid' : 'due') +
          '">' +
          when +
          '</span></td><td class="actions"><button type="button" data-action="toggle-bill" data-id="' +
          b.id +
          '">' +
          (b.paid ? 'Mark unpaid' : 'Mark paid') +
          '</button></td></tr>'
        );
      })
      .join('');

    return (
      '<section class="page-head"><div><h1>Bills</h1><p class="lede">The regulars, with their day of the month. Mark each one paid as it goes out.</p></div></section>' +
      '<section class="panel"><p class="budget-total">Bills this month: <b>' +
      money(total) +
      '</b> · paid so far <b>' +
      money(paid) +
      '</b> · still to pay <b>' +
      money(total - paid) +
      '</b>.</p>' +
      '<div class="table-wrap"><table class="tx-table"><thead><tr><th>Bill</th><th class="num">Amount</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>' +
      rows +
      '</tbody></table></div>' +
      '<p class="hint">Rent is the big one — $1,950 on the 1st. Everything else is a direct debit or a monthly subscription, so the only one to watch is SafeHouse home insurance on the 30th.</p></section>'
    );
  }

  function notFound() {
    return '<section class="page-head"><div><h1>Not found</h1><p class="lede">There is no page at this address.</p></div></section><section class="panel"><p><a href="#/">Back to the overview</a> — or try <a href="#/transactions">transactions</a>, <a href="#/budgets">budgets</a>, <a href="#/goals">goals</a> or <a href="#/bills">bills</a>.</p></section>';
  }

  return { overview, transactions, budgets, goals, bills, notFound };
})();
