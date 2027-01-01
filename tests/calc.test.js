import test from 'node:test'; import assert from 'node:assert';
import {buildDashboard,dubaiDate} from '../server/calc.js';
const branches=[{id:'1',name:'Harbour Branch',city:'Dubai',opened_on:'2025-01-01'},
 {id:'4',name:'Marina Branch',city:'Abu Dhabi',opened_on:'2026-11-20'}];
// Real data format: uppercase type/status, issued_at, amounts summed from invoice lines.
const inv=(o)=>({id:'5001',invoice_no:'SI-1-00001',branch_id:'1',client_name:'A',type:'SALE',
 status:'COMPLETED',issued_at:'2026-11-25T10:00:00Z',due_date:'2026-11-20',currency:'USD',
 fx_rate_to_aed:4,metal_amount:100,making_amount:10,vat_amount:5,total_amount:115,...o});
const base={today:'2026-11-26',branches,payments:[],lines:[]};
test('Dubai day boundary: 20:30 UTC is next Dubai day',()=>assert.equal(dubaiDate('2026-11-25T20:30:00Z'),'2026-11-26'));
test('revenue = (metal+making)*fx, excl VAT; returns subtract; purchases/cancelled/draft excluded',()=>{
 const d=buildDashboard({...base,invoices:[
  inv({}),inv({id:'5002',type:'SALE_RETURN',metal_amount:20,making_amount:0}),
  inv({id:'5003',type:'PURCHASE'}),inv({id:'5004',status:'CANCELLED'}),
  inv({id:'5005',status:'DRAFT'})]});
 assert.equal(d.totals.revenueYesterday,(110-20)*4);
 assert.equal(d.drills.revenueYesterday.reduce((s,r)=>s+r.amountAED,0),d.totals.revenueYesterday);
 assert.equal(d.drills.revenueYesterday[0].id,'SI-1-00001');});
test('owed uses total_amount minus payments in invoice currency; overdue after due date',()=>{
 const d=buildDashboard({...base,invoices:[inv({})],
  payments:[{id:'P1',invoice_id:'5001',paid_at:'2026-11-25T12:00:00Z',amount:15}]});
 assert.equal(d.totals.owed,(115-15)*4); assert.equal(d.totals.overdue,400); assert.equal(d.totals.cashYesterday,60);});
test('gold and silver line weights never added together',()=>{
 const d=buildDashboard({...base,invoices:[inv({})],lines:[
  {invoice_id:'5001',metal:'GOLD',weight_g:10},{invoice_id:'5001',metal:'SILVER',weight_g:500}]});
 assert.equal(d.weights.gold.yesterday,10); assert.equal(d.weights.silver.yesterday,500);});
test('series covers 14 days ending yesterday; ageing buckets overdue; silent new branch flagged',()=>{
 const d=buildDashboard({...base,invoices:[inv({}),inv({id:'5002',due_date:'2026-11-01'})]});
 assert.equal(d.series.length,14); assert.equal(d.series[13].date,'2026-11-25');
 assert.equal(d.ageing.reduce((s,a)=>s+a.count,0),2);
 assert.equal(d.stats.overdueCount,2);
 assert.ok(d.actions.some(a=>a.title.includes('Marina Branch')));});
