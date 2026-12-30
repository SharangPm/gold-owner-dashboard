import fs from 'node:fs'; import path from 'node:path'; import {DatabaseSync} from 'node:sqlite';
const parseCSV=text=>{const[head,...lines]=text.trim().split(/\r?\n/);const cols=head.split(',');
 return lines.filter(Boolean).map(l=>{const v=l.split(',');return Object.fromEntries(cols.map((c,i)=>[c,v[i]]))})};
// Reads data/ at startup into SQLite, so replacing the files is all a new company needs.
export function loadData(dir=path.join(process.cwd(),'data')){
 const today=fs.readFileSync(path.join(dir,'today.txt'),'utf8').trim();
 const branches=parseCSV(fs.readFileSync(path.join(dir,'branches.csv'),'utf8'));
 const invoices=parseCSV(fs.readFileSync(path.join(dir,'invoices.csv'),'utf8'));
 const payments=parseCSV(fs.readFileSync(path.join(dir,'payments.csv'),'utf8'));
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE invoices(id TEXT,branch_id TEXT,client_name TEXT,type TEXT,status TEXT,created_at TEXT,due_date TEXT,currency TEXT,fx_rate_to_aed REAL,metal TEXT,weight_grams REAL,metal_amount REAL,making_amount REAL,vat_amount REAL,total_amount REAL)');
 const ins=db.prepare('INSERT INTO invoices VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
 invoices.forEach(i=>ins.run(i.id,i.branch_id,i.client_name,i.type,i.status,i.created_at,i.due_date,i.currency,+i.fx_rate_to_aed,i.metal,+i.weight_grams,+i.metal_amount,+i.making_amount,+i.vat_amount,+i.total_amount));
 const rows=db.prepare('SELECT * FROM invoices').all();
 return{today,branches,payments,invoices:rows};
}
