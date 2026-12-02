const jwt=require('jsonwebtoken');
const pool=require('../config/database');
module.exports=async(req,res,next)=>{
 const header=req.headers.authorization||'';
 if(!header.startsWith('Bearer ')) return res.status(401).json({success:false,message:'Please log in.'});
 let decoded;
 try {decoded=jwt.verify(header.slice(7),process.env.JWT_SECRET,{algorithms:['HS256']});}
 catch {return res.status(401).json({success:false,message:'Session expired. Please log in again.'});}
 try {
  const {rows}=await pool.query('SELECT id,email,role,token_version,is_admin FROM users WHERE id=$1',[decoded.id]);
  if(!rows[0] || Number(decoded.token_version||0)!==rows[0].token_version) return res.status(401).json({success:false,message:'Session expired. Please log in again.'});
  req.user=rows[0];next();
 }catch(e){next(e);}
};
