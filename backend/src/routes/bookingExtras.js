const router=require('express').Router();
const pool=require('../config/database');
router.use(require('../middleware/auth'));
async function ownBooking(req){
 const {rows}=await pool.query(`SELECT b.*,e.owner_id,e.name AS equipment_name,u.name AS farmer_name,p.name AS provider_name
 FROM bookings b JOIN equipment e ON e.id=b.equipment_id JOIN users u ON u.id=b.farmer_id
 JOIN users p ON p.id=e.owner_id WHERE b.id=$1`,[req.params.id]);
 const b=rows[0];
 if(!b||!(b.farmer_id===req.user.id&&req.user.role==='farmer'||b.owner_id===req.user.id&&req.user.role==='provider'))throw Object.assign(new Error('Booking not found.'),{status:404});
 return b;
}
router.get('/:id/receipt',async(req,res,next)=>{try{
 const b=await ownBooking(req);
 if(b.payment_status!=='paid'||b.status!=='completed'||!(Number(b.total_amount)>0))return res.status(409).json({success:false,message:'A receipt is available after completion and confirmed payment.'});
 res.json({success:true,data:{receipt_number:`FC-${b.id}`,booking_id:b.id,equipment:b.equipment_name_snapshot||b.equipment_name,farmer:b.farmer_name,provider:b.provider_name,start_date:b.start_date,end_date:b.end_date,total_amount:b.total_amount,pricing_type:b.pricing_type,start_time:b.start_time,end_time:b.end_time,rate:b.rate_snapshot,payment_method:b.payment_method,paid_at:b.paid_at,note:'Manual payment receipt. Not a tax invoice or gateway verification.'}});
}catch(e){next(e);}});
// Reports remain private unless their author explicitly shared them at creation.
router.get('/:id/complaints', async (req,res,next) => {
  try {
    const booking = await ownBooking(req);
    const {rows} = await pool.query(`
      SELECT id, description, status, created_at, provider_reply,
        user_id=$2 AS mine, shared_provider_id IS NOT NULL AS shared,
        CASE WHEN user_id=$2 THEN resolution END AS resolution
      FROM complaints
      WHERE booking_id=$1 AND (user_id=$2 OR
        (shared_provider_id=$2 AND user_id=$3 AND $4::boolean))
      ORDER BY id DESC`, [booking.id, req.user.id, booking.farmer_id, req.user.role==='provider']);
    res.set('Cache-Control','private, no-store').json({success:true,data:rows});
  } catch(e) { next(e); }
});

router.post('/:id/complaints', async (req,res,next) => {
  try {
    const booking = await ownBooking(req);
    const {description,share_with_provider=false} = req.body || {};
    if (typeof description!=='string' || description.trim().length<10 || description.length>2000)
      return res.status(400).json({success:false,message:'Describe the problem in 10–2000 characters.'});
    if (typeof share_with_provider!=='boolean' || (share_with_provider && req.user.role!=='farmer'))
      return res.status(400).json({success:false,message:'Invalid sharing option.'});
    const {rows} = await pool.query(`
      INSERT INTO complaints(booking_id,user_id,description,shared_provider_id)
      VALUES($1,$2,$3,$4) RETURNING id,status,shared_provider_id IS NOT NULL AS shared`,
      [booking.id,req.user.id,description.trim(),share_with_provider ? booking.owner_id : null]);
    res.status(201).json({success:true,data:rows[0]});
  } catch(e) { next(e); }
});

router.put('/:id/complaints/:complaintId/reply', async (req,res,next) => {
  try {
    const booking = await ownBooking(req);
    if (req.user.role!=='provider') return res.status(403).json({success:false,message:'Provider only.'});
    const reply = req.body?.reply;
    if (typeof reply!=='string' || !reply.trim() || reply.length>2000)
      return res.status(400).json({success:false,message:'Enter a reply of up to 2000 characters.'});
    const {rows} = await pool.query(`
      UPDATE complaints SET provider_reply=$1
      WHERE id=$2 AND booking_id=$3 AND shared_provider_id=$4 AND user_id=$5
        AND status<>'resolved' AND provider_reply IS NULL RETURNING id`,
      [reply.trim(),req.params.complaintId,booking.id,req.user.id,booking.farmer_id]);
    if (!rows.length) return res.status(409).json({success:false,message:'Reply unavailable. Refresh the list.'});
    res.json({success:true,data:rows[0]});
  } catch(e) { next(e); }
});
module.exports=router;
