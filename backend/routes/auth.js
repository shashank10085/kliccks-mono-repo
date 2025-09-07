import { Router } from 'express';
import bcrypt from 'bcrypt';
import { db } from '../db.js';

const router = Router();

function requireAuth(req,res,next){
  if(req.session && req.session.userId) return next();
  return res.status(401).json({error:'Unauthorized'});
}

router.post('/register', async (req,res)=>{
  try{
    const {email,password} = req.body || {};
    if(!email || !password) return res.status(400).json({error:'Email and password required'});
    const normalized = String(email).trim().toLowerCase();
    const existing = await db.get('SELECT id FROM users WHERE email = ?', [normalized]);
    if(existing) return res.status(409).json({error:'Email already in use'});
    const hash = await bcrypt.hash(password,10);
    const now = new Date().toISOString();
    const result = await db.run('INSERT INTO users (email, password_hash, created_at) VALUES (?,?,?)', [normalized, hash, now]);
    return res.status(201).json({id: result.lastID, email: normalized});
  }catch(err){
    console.error(err); return res.status(500).json({error:'Server error'});
  }
});

router.post('/login', async (req,res)=>{
  try{
    const {email,password} = req.body || {};
    if(!email || !password) return res.status(400).json({error:'Email and password required'});
    const normalized = String(email).trim().toLowerCase();
    const user = await db.get('SELECT id, password_hash FROM users WHERE email = ?', [normalized]);
    if(!user) return res.status(401).json({error:'Invalid email or password'});
    const ok = await bcrypt.compare(password, user.password_hash);
    if(!ok) return res.status(401).json({error:'Invalid email or password'});
    req.session.userId = user.id; req.session.email = normalized;
    return res.json({message:'Logged in', email: normalized});
  }catch(err){console.error(err);return res.status(500).json({error:'Server error'});}
});

router.get('/me', (req,res)=>{
  if(req.session && req.session.userId) return res.json({authenticated:true,email:req.session.email});
  return res.json({authenticated:false});
});

router.post('/logout', (req,res)=>{
  if(req.session){ req.session.destroy(()=>{ res.clearCookie('sid'); return res.json({message:'Logged out'}); }); }
  else return res.json({message:'Logged out'});
});

router.get('/dashboard', requireAuth, (req,res)=>{
  return res.json({message:`Welcome to your dashboard, ${req.session.email}!`});
});

export default router;
