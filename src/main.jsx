import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

/* ---------- formatting helpers ---------- */

// Owners read "AED 4.79m" faster than "AED 4,786,833" — but the exact
// figure is always one tap away in the drawer, and shown in full there.
const money = (n) => {
  const abs = Math.abs(n);
  if (abs >= 1e6) return `AED ${(n / 1e6).toFixed(2)}m`;
  if (abs >= 1e3) return `AED ${Math.round(n / 1e3)}k`;
  return `AED ${Math.round(n)}`;
};
const moneyExact = (n) => 'AED ' + Math.round(n).toLocaleString('en-AE');
const weight = (g) => (g >= 1000 ? `${(g / 1000).toFixed(2)} kg` : `${g} g`);
const prettyDate = (iso) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
const shortDay = (iso) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'narrow' });
const initials = (name) =>
  name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/* Numbers count up once on load — it draws the eye to what changed,
   then gets out of the way. Respects prefers-reduced-motion. */
function useCountUp(target, ms = 700) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setValue(target);
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / ms);
      setValue(target * (1 - Math.pow(1 - t, 3))); // ease-out cubic
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

/* ---------- small pieces ---------- */

function Kpi({ label, value, note, tone, onOpen }) {
  const shown = useCountUp(value);
  return (
    <button type="button" className={`kpi ${tone || ''}`} onClick={onOpen}
      aria-label={`${label}: ${moneyExact(value)}. Show the records behind it.`}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{money(shown)}</span>
      <span className="kpi-note">{note}</span>
      <span className="kpi-open">See invoices →</span>
    </button>
  );
}

// Fourteen thin columns. Yesterday is inked dark; the rest sit quiet.
function Fortnight({ series }) {
  const max = Math.max(...series.map((s) => s.revenue), 1);
  const best = series.reduce((a, b) => (b.revenue > a.revenue ? b : a));
  return (
    <div className="fortnight">
      <div className="fortnight-head">
        <span>Revenue, last 14 days</span>
        <span className="muted">best day {money(best.revenue)}</span>
      </div>
      <div className="columns" role="img"
        aria-label={`Daily revenue for the last 14 days, peaking at ${moneyExact(best.revenue)}`}>
        {series.map((s, i) => (
          <div className="column" key={s.date} title={`${prettyDate(s.date)} — ${moneyExact(s.revenue)}`}>
            <i style={{ height: `${Math.max(4, (s.revenue / max) * 100)}%` }}
              className={i === series.length - 1 ? 'is-yesterday' : ''} />
            <small>{shortDay(s.date)}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function Drawer({ title, rows, onClose }) {
  const [query, setQuery] = useState('');
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.id} ${r.client} ${r.branch} ${r.label}`.toLowerCase().includes(q));
  }, [rows, query]);

  const total = rows.reduce((sum, r) => sum + r.amountAED, 0);

  return (
    <div className="scrim" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-label={title}>
        <header className="drawer-head">
          <div>
            <p className="eyebrow">Behind the number</p>
            <h2>{title}</h2>
          </div>
          <button type="button" className="close" ref={closeRef} onClick={onClose}
            aria-label="Close">×</button>
        </header>

        <input className="search" type="search" value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search invoice, client or branch…" />

        <div className="records">
          {visible.slice(0, 300).map((r) => (
            <div className="record" key={r.id + r.label + r.date}>
              <div>
                <strong>{r.client}</strong>
                <small>{r.id} · {r.branch} · {r.date} · {r.label}</small>
              </div>
              <span className={r.amountAED < 0 ? 'amount is-negative' : 'amount'}>
                {moneyExact(r.amountAED)}
              </span>
            </div>
          ))}
          {visible.length === 0 && <p className="empty">Nothing matches “{query}”.</p>}
          {visible.length > 300 && (
            <p className="empty">Showing the first 300 of {visible.length} — search to narrow it down.</p>
          )}
        </div>

        <footer className="drawer-foot">
          <span>{rows.length} record{rows.length === 1 ? '' : 's'} — they add up to</span>
          <strong>{moneyExact(total)}</strong>
        </footer>
      </aside>
    </div>
  );
}

/* ---------- the page ---------- */

const DRILL_TITLES = {
  revenueYesterday: 'Revenue yesterday',
  revenueMonth: 'Revenue this month',
  cashYesterday: 'Cash collected yesterday',
  overdue: 'Overdue — chase today',
  owed: 'Everything still owed to you',
  dueSoon: 'Falling due in the next 7 days',
  returnsMonth: 'Returns this month',
};

function App() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [drill, setDrill] = useState(null);

  const load = () => {
    setFailed(false);
    fetch('/api/dashboard')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(setData)
      .catch(() => setFailed(true));
  };
  useEffect(load, []);

  if (failed) {
    return (
      <main className="state">
        <h1>The figures didn’t load.</h1>
        <p>Check the connection, then try again.</p>
        <button type="button" className="retry" onClick={load}>Try again</button>
      </main>
    );
  }
  if (!data) {
    return (
      <main className="state" aria-busy="true">
        <p className="eyebrow">The Morning Ledger</p>
        <h1>Counting yesterday’s takings…</h1>
      </main>
    );
  }

  const t = data.totals;
  const monthTotal = data.branchRows.reduce((s, b) => s + b.month, 0) || 1;
  const bestBranch = [...data.branchRows].sort((a, b) => b.yesterday - a.yesterday)[0];
  const ahead = data.monthChangePct >= 0;

  // One plain-English sentence the owner can act on before coffee.
  const verdict = t.overdue > 0
    ? <>Yesterday brought in <b>{money(t.revenueYesterday)}</b> and the month is{' '}
        <b>{Math.abs(data.monthChangePct)}% {ahead ? 'ahead of' : 'behind'} last month</b> —{' '}
        but <b className="warn">{money(t.overdue)} is overdue</b> across{' '}
        {data.stats.overdueCount} invoices. That is today’s job.</>
    : <>Yesterday brought in <b>{money(t.revenueYesterday)}</b>, the month is{' '}
        <b>{Math.abs(data.monthChangePct)}% {ahead ? 'ahead of' : 'behind'} last month</b>,
        and nothing is overdue. A quiet morning.</>;

  return (
    <main>
      <header className="masthead">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <img src="/gold-bars.jpg" alt="" />
          </span>
          <div>
            <p className="eyebrow">The Morning Ledger</p>
            <h1>Good morning.</h1>
          </div>
        </div>
        <p className="masthead-date">
          {prettyDate(data.today)}<br />
          <span>Figures to close of business yesterday · AED</span>
        </p>
      </header>

      <p className="verdict">{verdict}</p>

      <section className="kpis" aria-label="Headline figures">
        <Kpi label="Revenue yesterday" value={t.revenueYesterday}
          note={`${data.stats.salesYesterday} sales, returns deducted, VAT excluded`}
          onOpen={() => setDrill('revenueYesterday')} />
        <Kpi label="Revenue this month" value={t.revenueMonth}
          note={`${ahead ? '▲' : '▼'} ${Math.abs(data.monthChangePct)}% vs same point last month`}
          onOpen={() => setDrill('revenueMonth')} />
        <Kpi label="Cash in yesterday" value={t.cashYesterday} tone="is-good"
          note={`${money(t.cashMonth)} collected this month`}
          onOpen={() => setDrill('cashYesterday')} />
        <Kpi label="Overdue — chase today" value={t.overdue} tone="is-bad"
          note={`${money(t.owed)} owed in total, incl. not yet due`}
          onOpen={() => setDrill('overdue')} />
      </section>

      <section className="board">
        <article className="card branches">
          <header>
            <h2>Branches</h2>
            <span className="muted">share of this month</span>
          </header>
          {data.branchRows.map((b) => (
            <div className="branch" key={b.name}>
              <div className="branch-name">
                <strong>{b.name}</strong>
                <small>{b.city} · {b.sales} sales · {money(b.yesterday)} yesterday</small>
              </div>
              <div className="branch-figure">
                <strong>{money(b.month)}</strong>
                <small>{Math.round((b.month / monthTotal) * 100)}%</small>
              </div>
              <div className="track" aria-hidden="true">
                <i style={{ width: `${(b.month / data.branchRows[0].month) * 100}%` }} />
              </div>
            </div>
          ))}
          <p className="card-foot">
            Strongest yesterday: <b>{bestBranch.name}</b> at {money(bestBranch.yesterday)}.
          </p>
          <Fortnight series={data.series} />
        </article>

        <article className="card today">
          <header>
            <h2>Deal with today</h2>
            <span className="muted">in this order</span>
          </header>
          <ol className="actions">
            {data.actions.map((a, i) => (
              <li key={a.title}>
                <button type="button" onClick={() => setDrill(a.drill)}>
                  <span className="action-no">{String(i + 1).padStart(2, '0')}</span>
                  <span className="action-body">
                    <strong>{a.title}
                      <em className={`tag tag-${a.level}`}>{a.level}</em>
                    </strong>
                    <small>{a.detail}</small>
                  </span>
                  <span className="action-arrow" aria-hidden="true">→</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="ageing">
            <h3>How late is the overdue money?</h3>
            {data.ageing.map((a) => (
              <div className="ageing-row" key={a.label}>
                <span>{a.label}</span>
                <span className="muted">{a.count} inv.</span>
                <strong>{money(a.amount)}</strong>
              </div>
            ))}
          </div>
        </article>

        <div className="side">
          <article className="card metal-card">
            <header><h2>Metal sold</h2><span className="muted">never added together</span></header>
            <div className="metals">
              <div className="metal is-gold">
                <span className="symbol">Au</span>
                <strong>{weight(data.weights.gold.yesterday)}</strong>
                <small>gold yesterday<br />{weight(data.weights.gold.month)} this month</small>
              </div>
              <div className="metal is-silver">
                <span className="symbol">Ag</span>
                <strong>{weight(data.weights.silver.yesterday)}</strong>
                <small>silver yesterday<br />{weight(data.weights.silver.month)} this month</small>
              </div>
            </div>
            <button type="button" className="text-link" onClick={() => setDrill('returnsMonth')}>
              Returns this month: {money(t.returnsMonth)} ({data.stats.returnsCount}) →
            </button>
          </article>

          <article className="card debtors">
            <header><h2>Who owes you most</h2></header>
            {data.topDebtors.map((d) => (
              <div className="debtor" key={d.client}>
                <span className="avatar" aria-hidden="true">{initials(d.client)}</span>
                <strong>{d.client}</strong>
                <span>{money(d.amount)}</span>
              </div>
            ))}
            <button type="button" className="text-link" onClick={() => setDrill('owed')}>
              See every unpaid invoice →
            </button>
          </article>
        </div>
      </section>

      <footer className="colophon">
        Tap any figure to see the invoices behind it — they always add up.
        Revenue excludes VAT and purchases. Days run on Dubai time.{' '}
        <a href="https://commons.wikimedia.org/wiki/File:400-oz-Gold-Bars-AB-01.jpg">
          Gold photo: Andrzej Barabasz (CC BY-SA, cropped)
        </a>
      </footer>

      {drill && (
        <Drawer title={DRILL_TITLES[drill]} rows={data.drills[drill]}
          onClose={() => setDrill(null)} />
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
