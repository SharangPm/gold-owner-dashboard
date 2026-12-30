# Notes — Owner Dashboard

**What I chose to show, and why.** The owner has two minutes and hates reports, so the
page answers four questions in order: *How did we do yesterday? How is the month going?
Did cash actually come in? What must I chase today?* Those are the four big numbers.
Below them: branches (where is it working?), "Deal with today" (actions, not data),
metal sold with gold and silver kept separate, and who owes the most. Every figure is
tappable and opens the exact invoices/payments behind it, adding up to the figure —
trust without a report. It is styled like a printed morning statement — one plain-English
verdict sentence first, then the numbers — because the owner reads paper, not dashboards.
A 14-day revenue strip and an overdue-ageing split (a week late vs a month late) tell him
whether yesterday was normal and how stale the chasing list is. On a laptop it fits one
screen; on a phone it stacks.

**What I left out.** Purchases, VAT, inventory valuation, staff performance, charts for
their own sake, and anything needing a date-range picker. The owner can ask the
accountant for those; this page is for the morning decision, not the audit.

**Three things this owner should do today** (from the sample data — the page regenerates
these from whatever data is loaded): 1) Chase the overdue invoices, starting with the
largest debtor named on screen. 2) Confirm payment dates for invoices falling due this
week before they become overdue. 3) Call the weakest branch yesterday and ask what
changed — stock, staffing or footfall.

**Assumptions.** Data arrives as `data/today.txt`, `branches.csv`, `invoices.csv`,
`payments.csv` (columns documented in README); replacing those files is enough for
another company — the app reads them at startup into SQLite, no code change. Revenue =
(metal + making) of completed sales minus completed returns, converted at each
invoice's `fx_rate_to_aed`, VAT and purchases excluded. A client owes `total_amount`
minus payments (payments are in the invoice currency) until paid; overdue when
`due_date` is before today. Returns are settled separately, so they never reduce what
a client owes. Days/months use Dubai time (UTC+4) on the UTC timestamps.

**Where I used AI.** AI helped scaffold the app, generate the sample dataset, draft the
UI and these notes. The business rules, calculation logic and tests were checked by
hand against the brief; the tests pin down VAT exclusion, returns, FX conversion,
Dubai day boundaries, owed/overdue maths, and gold/silver separation.
