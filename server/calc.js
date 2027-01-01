// Pure calculations. All money returned in AED. Dubai = UTC+4.
export const dubaiDate = iso => new Date(new Date(iso).getTime()+4*3600e3).toISOString().slice(0,10);
export const addDays=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const norm=v=>String(v||'').toLowerCase();
export const revenueAED = i => (norm(i.type)==='sale'?1:norm(i.type)==='sale_return'?-1:0)*(+i.metal_amount + +i.making_amount)*+i.fx_rate_to_aed;
const completed=i=>norm(i.status)==='completed';
const issued=i=>i.issued_at||i.created_at;
export function buildDashboard({invoices,payments,branches,today,lines=[]}){
 const yesterday=addDays(today,-1), monthStart=today.slice(0,8)+'01';
 const prevMonthStart=addDays(monthStart,-1).slice(0,8)+'01';
 const prevSameDay=addDays(prevMonthStart, (+yesterday.slice(8))-1);
 const branchName=id=>branches.find(b=>b.id===id)?.name||id;
 const invById=Object.fromEntries(invoices.map(i=>[i.id,i]));
 const paidBy={}; payments.forEach(p=>paidBy[p.invoice_id]=(paidBy[p.invoice_id]||0)+ +p.amount);
 const row=(i,amount,label)=>({id:i.invoice_no||i.id,date:dubaiDate(issued(i)),branch:branchName(i.branch_id),client:i.client_name,label,amountAED:Math.round(amount*100)/100});
 const revRows=pred=>invoices.filter(i=>completed(i)&&(norm(i.type)==='sale'||norm(i.type)==='sale_return')&&pred(dubaiDate(issued(i))))
   .map(i=>row(i,revenueAED(i),norm(i.type)==='sale_return'?'Sale return':'Sale')).sort((a,b)=>b.date.localeCompare(a.date));
 const cashRows=pred=>payments.filter(p=>pred(dubaiDate(p.paid_at))&&invById[p.invoice_id])
   .map(p=>{const i=invById[p.invoice_id];return{id:p.id,date:dubaiDate(p.paid_at),branch:branchName(i.branch_id),client:i.client_name,label:'Payment for '+(i.invoice_no||i.id),amountAED:Math.round(+p.amount*+i.fx_rate_to_aed*100)/100}})
   .sort((a,b)=>b.date.localeCompare(a.date));
 const owedInvoices=invoices.filter(i=>completed(i)&&norm(i.type)==='sale')
   .map(i=>({i,remaining:(+i.total_amount-(paidBy[i.id]||0))*+i.fx_rate_to_aed}))
   .filter(x=>x.remaining>0.01);
 const owedRows=list=>list.map(({i,remaining})=>({...row(i,remaining,i.due_date<today?'Overdue since '+i.due_date:'Due '+i.due_date)})).sort((a,b)=>b.amountAED-a.amountAED);
 const sum=rows=>Math.round(rows.reduce((s,r)=>s+r.amountAED,0)*100)/100;
 const drills={
  revenueYesterday:revRows(d=>d===yesterday),
  revenueMonth:revRows(d=>d>=monthStart&&d<today),
  revenuePrevMonth:revRows(d=>d>=prevMonthStart&&d<=prevSameDay),
  cashYesterday:cashRows(d=>d===yesterday),
  cashMonth:cashRows(d=>d>=monthStart&&d<today),
  owed:owedRows(owedInvoices),
  overdue:owedRows(owedInvoices.filter(x=>x.i.due_date<today)),
  dueSoon:owedRows(owedInvoices.filter(x=>x.i.due_date>=today&&x.i.due_date<=addDays(today,7))),
  returnsMonth:invoices.filter(i=>completed(i)&&norm(i.type)==='sale_return'&&dubaiDate(issued(i))>=monthStart&&dubaiDate(issued(i))<today)
    .map(i=>row(i,-revenueAED(i),'Return')).sort((a,b)=>b.amountAED-a.amountAED),
 };
 const branchRows=branches.map(b=>{
   const y=revRows(d=>d===yesterday).filter(r=>r.branch===b.name);
   const m=invoices.filter(i=>i.branch_id===b.id&&completed(i)&&(norm(i.type)==='sale'||norm(i.type)==='sale_return')&&dubaiDate(issued(i))>=monthStart&&dubaiDate(issued(i))<today);
   return{name:b.name,city:b.city,yesterday:sum(y),month:Math.round(m.reduce((s,i)=>s+revenueAED(i),0)),sales:m.filter(i=>norm(i.type)==='sale').length,opened_on:b.opened_on||null};
 }).sort((a,b)=>b.month-a.month);
 const weights={};
 for(const metal of ['gold','silver']){
   // Weights live on invoice lines; gold and silver are never added together.
   const sel=pred=>lines.filter(l=>{const i=invById[l.invoice_id];
     return i&&completed(i)&&norm(i.type)==='sale'&&norm(l.metal)===metal&&pred(dubaiDate(issued(i)))})
     .reduce((s,l)=>s+ +(l.weight_g??l.weight_grams??0),0);
   weights[metal]={yesterday:Math.round(sel(d=>d===yesterday)),month:Math.round(sel(d=>d>=monthStart&&d<today))};
 }
 const debtors={}; owedInvoices.forEach(({i,remaining})=>{debtors[i.client_name]=(debtors[i.client_name]||0)+remaining});
 const topDebtors=Object.entries(debtors).map(([client,amount])=>({client,amount:Math.round(amount)})).sort((a,b)=>b.amount-a.amount).slice(0,4);
 const totals=Object.fromEntries(Object.entries(drills).map(([k,v])=>[k,sum(v)]));
 const actions=[];
 if(totals.overdue>0) actions.push({level:'urgent',title:'Chase overdue money',detail:`${drills.overdue.length} invoices overdue. Start with ${drills.overdue[0].client} (${drills.overdue[0].id}).`,drill:'overdue'});
 if(totals.dueSoon>0) actions.push({level:'today',title:'Payments due this week',detail:`${drills.dueSoon.length} unpaid invoices fall due in the next 7 days — confirm payment dates now.`,drill:'dueSoon'});
 const silent=branchRows.filter(b=>b.month===0&&b.opened_on&&b.opened_on<today);
 silent.forEach(b=>actions.push({level:'watch',title:`${b.name} has not sold yet`,detail:`Opened ${b.opened_on} in ${b.city} and has no sales this month — check stock, staffing and whether it is trading.`,drill:'revenueMonth'}));
 const trading=branchRows.filter(b=>b.month>0);
 const weakest=[...trading].sort((a,b)=>a.yesterday-b.yesterday)[0];
 if(weakest&&weakest.yesterday<trading.reduce((m,b)=>Math.max(m,b.yesterday),0))
   actions.push({level:'watch',title:`Check ${weakest.name}`,detail:`Lowest revenue yesterday among trading branches. Ask the branch head what changed — stock, staffing or footfall.`,drill:'revenueYesterday'});
 if(drills.returnsMonth.length) actions.push({level:'watch',title:'Review returns',detail:`${drills.returnsMonth.length} returns this month. Check the largest for a quality or pricing pattern.`,drill:'returnsMonth'});
 // Last 14 days of revenue, so the owner can see the shape of the fortnight.
 const series=Array.from({length:14},(_,n)=>{const date=addDays(yesterday,n-13);
   return{date,revenue:sum(revRows(d=>d===date))}});
 // How stale the overdue money is — a week late is a phone call, a month late is a problem.
 const ageDays=i=>Math.round((new Date(today)-new Date(i.due_date))/86400e3);
 const ageing=[['1–7 days late',x=>ageDays(x.i)<=7],['8–30 days late',x=>ageDays(x.i)>7&&ageDays(x.i)<=30],
   ['Over a month late',x=>ageDays(x.i)>30]].map(([label,pred])=>{
   const list=owedInvoices.filter(x=>x.i.due_date<today&&pred(x));
   return{label,count:list.length,amount:Math.round(list.reduce((s,x)=>s+x.remaining,0))}});
 const salesYesterday=drills.revenueYesterday.filter(r=>r.label==='Sale').length;
 return{today,yesterday,totals,drills,branchRows,weights,topDebtors,actions:actions.slice(0,4),series,ageing,
   stats:{salesYesterday,overdueCount:drills.overdue.length,dueSoonCount:drills.dueSoon.length,
     returnsCount:drills.returnsMonth.length},
   monthChangePct:totals.revenuePrevMonth?Math.round((totals.revenueMonth/totals.revenuePrevMonth-1)*100):null};
}
