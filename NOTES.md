# NOTES.md — Owner Dashboard

## 1. What I chose to show and why

I approached this dashboard from the perspective of a jewellery business owner who needs to understand the business quickly without going through multiple reports.

I focused on four questions: How did the business perform yesterday? How is the month progressing? How much money was actually collected? What needs attention today?

These are presented through four primary KPIs. Below them, I included branch performance, today's priorities, separate gold and silver sales, and customers with the highest outstanding balances.

Every KPI is clickable and opens the underlying invoices or payment records, allowing the owner to verify the figures. I also included a 14-day revenue trend and overdue ageing to provide better visibility into business performance and pending collections.

The interface follows a simple, statement-inspired design with a plain-English summary and a responsive layout for desktop and mobile.

## 2. What I left out

I excluded purchases, VAT reporting, inventory valuation, staff performance, unnecessary charts and complex date-range filters. These can be handled through dedicated reports. The focus here is daily business monitoring and decision-making.

## 3. Three things the owner should do today

Based on the sample dataset, the dashboard highlights:

1. Follow up on overdue invoices, starting with the customer having the largest outstanding balance.
2. Confirm payment dates for invoices approaching their due dates.
3. Investigate the branch with the weakest performance yesterday and identify possible reasons, such as stock, staffing or customer footfall.

These recommendations are generated from the loaded business data.

## 4. Assumptions

- Input data comes from `data/today.txt`, `branches.csv`, `invoices.csv` and `payments.csv`, following the documented README structure.
- Data is loaded into SQLite at application startup.
- Revenue = completed sales (metal + making charges) minus completed returns, converted into AED using each invoice's `fx_rate_to_aed`. VAT and purchases are excluded.
- Outstanding balance = invoice total minus payments received, with payments calculated in the original invoice currency.
- Returns are settled separately and do not directly reduce customer outstanding balances.
- An invoice is overdue when its due date is before the current business date and it has an outstanding balance.
- Daily and monthly calculations use Dubai time (UTC+4).

## 5. Where I used AI

I used AI occasionally to help with initial scaffolding and speed up some repetitive implementation tasks. The business logic, dashboard structure, calculation requirements and testing were reviewed and refined against the actual requirements. I focused particularly on making sure the financial calculations, payment handling, timezone boundaries and gold/silver separation followed the intended business rules.