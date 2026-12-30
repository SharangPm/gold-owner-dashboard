# The Morning Ledger — Gold & Silver Owner Dashboard
One-screen morning page, styled like a printed statement: for a non-technical owner: yesterday/month revenue, cash
collected, overdue money to chase, branch performance, metal sold, top debtors.
Tap any figure to see the invoices behind it.

## Run
```bash
npm install
npm start        # builds the React app, serves on http://localhost:3000
npm test         # calculation tests
```
Stack: React + Node/Express + SQLite (built-in `node:sqlite`, loaded at startup).

## Data (replace these files for another company — no code change)
- `data/today.txt` — `YYYY-MM-DD`; data ends the evening before.
- `data/branches.csv` — `id,name,city`
- `data/invoices.csv` — `id,branch_id,client_name,type(sale|sale_return|purchase),status,created_at(UTC ISO),due_date,currency,fx_rate_to_aed,metal(gold|silver),weight_grams,metal_amount,making_amount,vat_amount,total_amount`
- `data/payments.csv` — `id,invoice_id,paid_at(UTC ISO),amount,currency` (invoice currency)

Sample data is included so the app runs immediately. See NOTES.md for decisions.
