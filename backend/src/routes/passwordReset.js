const router=require('express').Router();
const crypto=require('node:crypto');
const bcrypt=require('bcryptjs');
const nodemailer=require('nodemailer');
const pool=require('../config/database');
const limit=require('../middleware/authLimit');
const digest=token=>crypto.createHash('sha256').update(token).digest('hex');
router.post('/forgot-password',limit,async(req,res,next)=>{
 try {
  if(!process.env.SMTP_HOST||!process.env.SMTP_FROM) return res.status(503).json({success:false,message:'Password recovery is not configured. Contact support.'});
  const email=String(req.body.email||'').trim().toLowerCase();
  const {rows}=await pool.query('SELECT id,email FROM users WHERE email=$1',[email]);
  if(rows[0]) {
   const token=crypto.randomBytes(24).toString('hex');
   await pool.query(`INSERT INTO password_resets(user_id,token_hash,expires_at) VALUES($1,$2,now()+interval '15 minutes')
    ON CONFLICT(user_id) DO UPDATE SET token_hash=$2,expires_at=now()+interval '15 minutes'`,[rows[0].id,digest(token)]);
   const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||587),secure:process.env.SMTP_PORT==='465',requireTLS:process.env.SMTP_PORT!=='465',auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD},connectionTimeout:8000,socketTimeout:10000});
   try {await transport.sendMail({from:process.env.SMTP_FROM,to:rows[0].email,subject:'FarmConnect password reset',text:`Paste this reset code in FarmConnect:\n\n${token}\n\nIt expires in 15 minutes. If you did not request this, ignore this message.`});}
   catch {console.error('password_reset_delivery_failed');} // do not disclose account existence
  }
  res.json({success:true,message:'If the account exists, a reset code will be emailed. Check your inbox and spam folder.'});
 }catch(e){next(e);}
});
router.post('/reset-password',limit,async(req,res,next)=>{
 let client;
 try {
  const {token,password}=req.body;
  if(typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72) return res.status(400).json({success:false,message:'Use at least 8 characters and at most 72 UTF-8 bytes.'});
  if(typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token.trim()))return res.status(400).json({success:false,message:'Invalid or expired reset code.'});
  client=await pool.connect();await client.query('BEGIN');
  const {rows}=await client.query(`DELETE FROM password_resets WHERE token_hash=$1 AND expires_at>now() RETURNING user_id`,[digest(token.trim())]);
  if(!rows[0]){await client.query('ROLLBACK');return res.status(400).json({success:false,message:'Invalid or expired reset code.'});}
  const hash=await bcrypt.hash(password,12);
  await client.query('UPDATE users SET password=$1,token_version=token_version+1 WHERE id=$2',[hash,rows[0].user_id]);
  await client.query('COMMIT');res.json({success:true,message:'Password changed. Log in again on your devices.'});
 }catch(e){if(client)await client.query('ROLLBACK').catch(()=>{});next(e);}finally{client?.release();}
});
module.exports=router;
