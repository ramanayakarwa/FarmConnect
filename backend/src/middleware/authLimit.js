const crypto=require('node:crypto');
const pool=require('../config/database');
module.exports=async(req,res,next)=>{
 try {
  const email=String(req.body.email||'').trim().toLowerCase();
  // Persistent counters work across Vercel instances. Never store raw emails/IPs.
  const key=crypto.createHash('sha256').update(`${req.path}:${email||req.ip}`).digest('hex');
  const {rows}=await pool.query(`INSERT INTO auth_limits(key,hits,expires_at) VALUES($1,1,now()+interval '15 minutes')
   ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN auth_limits.expires_at<now() THEN 1 ELSE auth_limits.hits+1 END,
   expires_at=CASE WHEN auth_limits.expires_at<now() THEN now()+interval '15 minutes' ELSE auth_limits.expires_at END RETURNING hits`,[key]);
  if(rows[0].hits>15)return res.status(429).json({success:false,message:'Too many attempts. Try again in 15 minutes.'});
  next();
 }catch(e){next(e);}
};
