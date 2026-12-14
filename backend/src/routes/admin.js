const router=require('express').Router();
const pool=require('../config/database');
router.use(require('../middleware/auth'));
router.use((req,res,next)=>req.user.is_admin?next():res.status(403).json({success:false,message:'Administrator access required.'}));
router.get('/',async(req,res,next)=>{try{
 const counts=await pool.query(`SELECT (SELECT count(*) FROM users) AS users,(SELECT count(*) FROM equipment) AS equipment,(SELECT count(*) FROM bookings) AS bookings,(SELECT count(*) FROM complaints WHERE status<>'resolved') AS open_complaints`);
 const providers=await pool.query(`SELECT id,name,email,provider_verified FROM users WHERE role='provider' ORDER BY provider_verified ASC,id DESC LIMIT 100`);
 const complaints=await pool.query(`SELECT id,booking_id,description,status,resolution,provider_reply,shared_provider_id IS NOT NULL AS shared FROM complaints ORDER BY (status='resolved') ASC,id DESC LIMIT 100`);
 res.json({success:true,data:{counts:counts.rows[0],providers:providers.rows,complaints:complaints.rows}});
}catch(e){next(e);}});
router.put('/providers/:id',async(req,res,next)=>{let c;try{
 if(typeof req.body.verified!=='boolean')return res.status(400).json({success:false,message:'verified must be true or false.'});
 c=await pool.connect();await c.query('BEGIN');
 const {rows}=await c.query(`UPDATE users SET provider_verified=$1 WHERE id=$2 AND role='provider' RETURNING id,provider_verified`,[req.body.verified,req.params.id]);
 if(!rows[0]){await c.query('ROLLBACK');return res.status(404).json({success:false,message:'Provider not found.'});}
 await c.query('INSERT INTO admin_audit(admin_id,action,target_id) VALUES($1,$2,$3)',[req.user.id,req.body.verified?'verify_provider':'unverify_provider',req.params.id]);await c.query('COMMIT');res.json({success:true,data:rows[0]});
}catch(e){if(c)await c.query('ROLLBACK').catch(()=>{});next(e);}finally{c?.release();}});
router.put('/complaints/:id',async(req,res,next)=>{let c;try{
 if(!['open','reviewing','resolved'].includes(req.body.status)||typeof req.body.resolution!=='string'||req.body.resolution.length>2000||(req.body.status==='resolved'&&!req.body.resolution.trim()))return res.status(400).json({success:false,message:'Supply a valid status and resolution (required when resolved).'});
 c=await pool.connect();await c.query('BEGIN');
 const {rows}=await c.query('UPDATE complaints SET status=$1,resolution=$2 WHERE id=$3 RETURNING id,status',[req.body.status,req.body.resolution.trim(),req.params.id]);
 if(!rows[0]){await c.query('ROLLBACK');return res.status(404).json({success:false,message:'Complaint not found.'});}
 await c.query('INSERT INTO admin_audit(admin_id,action,target_id) VALUES($1,$2,$3)',[req.user.id,'complaint_'+req.body.status,req.params.id]);await c.query('COMMIT');res.json({success:true,data:rows[0]});
}catch(e){if(c)await c.query('ROLLBACK').catch(()=>{});next(e);}finally{c?.release();}});
module.exports=router;
