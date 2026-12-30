import app from './app.js';
app.listen(process.env.PORT||3000,()=>console.log('Owner dashboard on http://localhost:'+(process.env.PORT||3000)));
