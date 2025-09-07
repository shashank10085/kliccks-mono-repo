import express from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './db.js';
import authRouter from './routes/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev_secret_change_me';
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:3000';

app.use(cors({ origin: FRONTEND_ORIGIN, credentials: true }));
app.use(cookieParser());
app.use(express.json());

app.use(session({
  name: 'sid',
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly:true, secure:false, sameSite:'lax', maxAge:1000*60*60*24*7 }
}));

app.get('/api/health', (req,res)=>res.json({ok:true,time:new Date().toISOString()}));
app.use('/api', authRouter);

app.listen(PORT, ()=>{
  console.log(`[backend] listening on http://localhost:${PORT}`);
  console.log(`[backend] CORS allowed origin: ${FRONTEND_ORIGIN}`);
});
