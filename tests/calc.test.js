import test from 'node:test'; import assert from 'node:assert';
import {buildDashboard,dubaiDate} from '../server/calc.js';
const branches=[{id:'B1',name:'Deira',city:'Dubai'}];
const inv=(o)=>({id:'I1',branch_id:'B1',client_name:'A',type:'sale',status:'completed',created_at:'2026-12-29T10:00:00Z',due_date:'2026-12-20',currency:'USD',fx_rate_to_aed:4,metal:'gold',weight_grams:10,metal_amount:100,making_amount:10,vat_amount:5,total_amount:115,...o});
test('Dubai day boundary: 20:30 UTC is next Dubai day',()=>assert.equal(dubaiDate('2026-12-29T20:30:00Z'),'2026-12-30'));
test('revenue = (metal+making)*fx, excl VAT; returns subtract; purchases/cancelled excluded',()=>{
 const d=buildDashboard({today:'2026-12-30',branches,payments:[],invoices:[
  inv({}),inv({id:'I2',type:'sale_return',metal_amount:20,making_amount:0}),
  inv({id:'I3',type:'purchase'}),inv({id:'I4',status:'cancelled'})]});
 assert.equal(d.totals.revenueYesterday,(110-20)*4);
 assert.equal(d.drills.revenueYesterday.reduce((s,r)=>s+r.amountAED,0),d.totals.revenueYesterday);});
test('owed uses total_amount minus payments in invoice currency; overdue after due date',()=>{
 const d=buildDashboard({today:'2026-12-30',branches,invoices:[inv({})],
  payments:[{id:'P1',invoice_id:'I1',paid_at:'2026-12-29T12:00:00Z',amount:15,currency:'USD'}]});
 assert.equal(d.totals.owed,(115-15)*4); assert.equal(d.totals.overdue,400); assert.equal(d.totals.cashYesterday,60);});
test('gold and silver weights never added together',()=>{
 const d=buildDashboard({today:'2026-12-30',branches,payments:[],invoices:[inv({}),inv({id:'I2',metal:'silver',weight_grams:500})]});
 assert.equal(d.weights.gold.yesterday,10); assert.equal(d.weights.silver.yesterday,500);});
test('series covers 14 days ending yesterday; ageing buckets overdue by staleness',()=>{
 const d=buildDashboard({today:'2026-12-30',branches,payments:[],invoices:[inv({}),inv({id:'I2',due_date:'2026-12-01'})]});
 assert.equal(d.series.length,14); assert.equal(d.series[13].date,'2026-12-29');
 assert.equal(d.ageing.reduce((s,a)=>s+a.count,0),2);
 assert.equal(d.stats.overdueCount,2);});
