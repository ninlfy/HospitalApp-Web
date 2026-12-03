import {openDb} from './db.js';
import {createApp} from './app.js';
const port=Number(process.env.PORT||3000);const db=openDb();const server=createApp(db).listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`Hospital: http://127.0.0.1:${port}`));
process.on('SIGINT',()=>server.close(()=>{db.close();process.exit(0);}));
