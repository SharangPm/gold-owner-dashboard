import fs from 'node:fs'; import path from 'node:path'; import {DatabaseSync} from 'node:sqlite';
// Minimal CSV parser handling quoted fields.
const parseCSV=text=>{const rows=[];let row=[],cur='',q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
  else if(c==='"')q=true; else if(c===','){row.push(cur);cur=''}
  else if(c==='\n'){row.push(cur.replace(/\r$/,''));rows.push(row);row=[];cur=''}
  else cur+=c}
 if(cur||row.length){row.push(cur.replace(/\r$/,''));rows.push(row)}
 const[head,...lines]=rows.filter(r=>r.some(v=>v!==''));
 return lines.map(v=>Object.fromEntries(head.map((c,i)=>[c,v[i]??''])))};
// Reads data/ at startup into SQLite, so replacing the files is all a new company needs.
// Format: today.txt, branches.csv, clients.csv, invoices.csv, invoice_lines.csv, payments.csv
export function loadData(dir=path.join(process.cwd(),'data')){
 const read=f=>parseCSV(fs.readFileSync(path.join(dir,f),'utf8'));
 const today=fs.readFileSync(path.join(dir,'today.txt'),'utf8').trim();
 const branches=read('branches.csv'), clients=read('clients.csv'),
       invoices=read('invoices.csv'), lines=read('invoice_lines.csv'), payments=read('payments.csv');
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE branches(id TEXT,name TEXT,city TEXT,opened_on TEXT);
  CREATE TABLE clients(id TEXT,code TEXT,name TEXT,type TEXT,country TEXT);
  CREATE TABLE invoices(id TEXT,invoice_no TEXT,branch_id TEXT,client_id TEXT,type TEXT,status TEXT,
    currency TEXT,fx_rate_to_aed REAL,issued_at TEXT,total_amount REAL,due_date TEXT);
  CREATE TABLE invoice_lines(id TEXT,invoice_id TEXT,metal TEXT,weight_g REAL,
    metal_amount REAL,making_amount REAL,vat_amount REAL);
  CREATE TABLE payments(id TEXT,invoice_id TEXT,paid_at TEXT,amount REAL)`);
 const put=(sql,rows,fn)=>{const s=db.prepare(sql);rows.forEach(r=>s.run(...fn(r)))};
 put('INSERT INTO branches VALUES (?,?,?,?)',branches,b=>[b.id,b.name,b.city,b.opened_on||null]);
 put('INSERT INTO clients VALUES (?,?,?,?,?)',clients,c=>[c.id,c.code,c.name,c.type,c.country]);
 put('INSERT INTO invoices VALUES (?,?,?,?,?,?,?,?,?,?,?)',invoices,
   i=>[i.id,i.invoice_no,i.branch_id,i.client_id,i.type,i.status,i.currency,+i.fx_rate_to_aed,i.issued_at,+i.total_amount,i.due_date||null]);
 put('INSERT INTO invoice_lines VALUES (?,?,?,?,?,?,?)',lines,
   l=>[l.id,l.invoice_id,l.metal,+l.weight_g,+l.metal_amount,+l.making_amount,+l.vat_amount]);
 put('INSERT INTO payments VALUES (?,?,?,?)',payments,p=>[p.id,p.invoice_id,p.paid_at,+p.amount]);
 // Join in SQL: one row per invoice with its client and summed line amounts.
 const rows=db.prepare(`SELECT i.*, c.name AS client_name,
   COALESCE(SUM(l.metal_amount),0) AS metal_amount,
   COALESCE(SUM(l.making_amount),0) AS making_amount,
   COALESCE(SUM(l.vat_amount),0) AS vat_amount
   FROM invoices i LEFT JOIN clients c ON c.id=i.client_id
   LEFT JOIN invoice_lines l ON l.invoice_id=i.id GROUP BY i.id`).all();
 return{today,branches:db.prepare('SELECT * FROM branches').all(),
   payments:db.prepare('SELECT * FROM payments').all(),invoices:rows,
   lines:db.prepare('SELECT * FROM invoice_lines').all()};
}
