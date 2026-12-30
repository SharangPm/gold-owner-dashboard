import express from 'express'; import path from 'node:path'; import fs from 'node:fs';
import {loadData} from './loadData.js'; import {buildDashboard} from './calc.js';
const app=express(); const dashboard=buildDashboard(loadData());
app.get('/api/dashboard',(req,res)=>res.json(dashboard));
const dist=path.join(process.cwd(),'dist');
if(fs.existsSync(dist)){app.use(express.static(dist));app.get('*',(req,res)=>res.sendFile(path.join(dist,'index.html')))}
export default app;
