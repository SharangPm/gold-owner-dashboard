import React,{useEffect,useState} from 'react'; import {createRoot} from 'react-dom/client'; import './styles.css';
const fmt=n=>'AED '+Math.round(n).toLocaleString('en-AE');
const kg=g=>g>=1000?(g/1000).toFixed(2)+' kg':g+' g';
function App(){
 const[d,setD]=useState(null);const[drill,setDrill]=useState(null);
 useEffect(()=>{fetch('/api/dashboard').then(r=>r.json()).then(setD)},[]);
 if(!d)return <main className="loading">Loading your business…</main>;
 const t=d.totals;
 const Kpi=({label,value,sub,k,tone})=> <button className={'kpi '+tone} onClick={()=>setDrill(k)}><span>{label}</span><strong>{fmt(value)}</strong><small>{sub} · tap to see invoices</small></button>;
 const rows=drill?d.drills[drill]:[]; const total=rows.reduce((s,r)=>s+r.amountAED,0);
 return <main>
  <header><div><h1>Good morning.</h1><p>Yesterday at a glance · {d.yesterday} · all amounts in AED</p></div>
  <div className="verdict">{d.monthChangePct>=0?'▲':'▼'} Month revenue {Math.abs(d.monthChangePct)}% {d.monthChangePct>=0?'ahead of':'behind'} last month</div></header>
  <section className="kpis">
   <Kpi label="Revenue yesterday" value={t.revenueYesterday} sub="Sales minus returns, excl. VAT" k="revenueYesterday"/>
   <Kpi label="Revenue this month" value={t.revenueMonth} sub="Month to yesterday" k="revenueMonth"/>
   <Kpi label="Cash collected yesterday" value={t.cashYesterday} sub={`${fmt(t.cashMonth)} this month`} k="cashYesterday" tone="green"/>
   <Kpi label="Overdue — chase today" value={t.overdue} sub={`${fmt(t.owed)} owed in total`} k="overdue" tone="red"/>
  </section>
  <section className="grid">
   <div className="card"><h2>Branches this month</h2>{d.branchRows.map(b=><div className="row" key={b.name}>
     <div><b>{b.name}</b><small>{b.city} · {b.sales} sales</small></div>
     <div className="bar"><i style={{width:(b.month/d.branchRows[0].month*100)+'%'}}/></div>
     <div className="num"><b>{fmt(b.month)}</b><small>{fmt(b.yesterday)} yesterday</small></div></div>)}</div>
   <div className="card actions"><h2>Deal with today</h2>{d.actions.map((a,i)=><button key={i} onClick={()=>setDrill(a.drill)}>
     <em className={a.level}>{a.level}</em><b>{a.title}</b><small>{a.detail}</small></button>)}</div>
   <div className="card"><h2>Metal sold</h2>
     <div className="metal"><span>🟡 Gold</span><b>{kg(d.weights.gold.yesterday)}</b><small>yesterday · {kg(d.weights.gold.month)} this month</small></div>
     <div className="metal"><span>⚪ Silver</span><b>{kg(d.weights.silver.yesterday)}</b><small>yesterday · {kg(d.weights.silver.month)} this month</small></div>
     <button className="link" onClick={()=>setDrill('returnsMonth')}>Returns this month: {fmt(t.returnsMonth)} →</button></div>
   <div className="card"><h2>Who owes you most</h2>{d.topDebtors.map(x=><div className="row simple" key={x.client}><span>{x.client}</span><b>{fmt(x.amount)}</b></div>)}
     <button className="link" onClick={()=>setDrill('owed')}>See all unpaid invoices →</button></div>
  </section>
  {drill&&<div className="overlay" onClick={()=>setDrill(null)}><aside onClick={e=>e.stopPropagation()}>
   <button className="close" onClick={()=>setDrill(null)}>✕</button><h2>Behind the number</h2>
   <p>{rows.length} records · they add up to <b>{fmt(total)}</b></p>
   <div className="table">{rows.slice(0,200).map(r=><div className="trow" key={r.id+r.label}>
     <span>{r.id}<small>{r.date} · {r.branch} · {r.client} · {r.label}</small></span>
     <b className={r.amountAED<0?'neg':''}>{fmt(r.amountAED)}</b></div>)}</div>
  </aside></div>}
 </main>
}
createRoot(document.getElementById('root')).render(<App/>);
