[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/tangyucheng816-ui/best-household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/tangyucheng816-ui/best-household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# HomeLedger — the household budget site

A working household budget site for one family, built for make.fun's
"Make the best household budget site" bounty
(https://make.fun/bounty/best-household-budget-site-20261126-1457).

## What it is

HomeLedger follows the Rivera household — Maya (teacher) and Jordan (nurse),
with Leo (8) and Sofia (5) — through its money. Five sections, all reached
from the header:

- **Overview** — income, spending, savings and what is left for the month;
  spending by category, six months of income vs spending, budgets at a
  glance, notes computed from the figures, savings goals and the next bill.
- **Transactions** — every transaction, with a month, category and search
  filter, and a form to add, edit or delete each one.
- **Budgets** — one monthly budget per category, editable in place.
- **Goals** — savings goals with progress bars, add-money forms and a
  form to start a new goal.
- **Bills** — recurring bills with their day of the month, markable paid.

Every figure on every page is computed from the household's transactions
in `app/data.js`. Changes are saved in the browser (localStorage) and
reflected everywhere at once. Nothing leaves the device, and the site
loads nothing over the network.

## Run it

The site is static files under `app/` — no build step. Open
`app/index.html` in a browser, or serve it:

```sh
python3 -m http.server --directory app 8080
```

## Hand it in

`main.ts` (Node 22) copies `app/` and `screenshots/` to the output
directory and writes `dossier.json` with the kit's library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots of the site are in `screenshots/` (see `shots.json` for which
view each one shows).
