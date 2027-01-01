# The Morning Ledger — Gold & Silver Owner Dashboard
One-screen morning page, styled like a printed statement, for a non-technical owner:
yesterday/month revenue, cash collected, overdue money to chase, branch performance,
metal sold, top debtors. Tap any figure to see the invoices behind it — they add up.

Live demo: https://gold-owner-dashboard.vercel.app

## Run
```bash
npm install
npm start        # builds the React app, serves on http://localhost:3000
npm test         # calculation tests
```
Stack: React + Node/Express + SQLite (built-in `node:sqlite`, loaded at startup).

## Data (replace these files for another company — no code change)
The app reads the `data/` folder at startup into SQLite tables and joins them in SQL.
- `data/today.txt` — `YYYY-MM-DD`; data ends the evening before.
- `data/branches.csv` — `id,name,city,opened_on`
- `data/clients.csv` — `id,code,name,type,country`
- `data/invoices.csv` — `id,invoice_no,branch_id,client_id,type(SALE|SALE_RETURN|PURCHASE),status(COMPLETED|CANCELLED|DRAFT),currency,fx_rate_to_aed,issued_at(UTC ISO),total_amount,due_date`
- `data/invoice_lines.csv` — `id,invoice_id,metal(GOLD|SILVER),weight_g,metal_amount,making_amount,vat_amount`
- `data/payments.csv` — `id,invoice_id,paid_at(UTC ISO),amount` (invoice currency)

Revenue = (metal + making) of completed sales minus completed sale returns, converted
at each invoice's `fx_rate_to_aed`; VAT and purchases excluded. A client owes
`total_amount` minus payments until paid; overdue after `due_date`. Days/months use
Dubai time (UTC+4). Gold and silver weights are never added together.
See NOTES.md for decisions.
