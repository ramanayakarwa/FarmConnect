const router = require('express').Router();
const auth = require('../middleware/auth');
const pool = require('../config/database');
const version = '2026-12-v1';

router.post('/privacy',auth,async(req,res,next)=>{
  try {
    if(req.body.version !== version) return res.status(400).json({message:'Please read the current privacy notice.'});
    await pool.query('UPDATE users SET privacy_version=$1,privacy_accepted_at=now() WHERE id=$2 AND privacy_version IS DISTINCT FROM $1',[version,req.user.id]);
    res.json({success:true,version});
  } catch(error){next(error);}
});

router.put('/push/device',auth,async(req,res,next)=>{
  try {
    const {token,enabled}=req.body;
    if(typeof enabled!=='boolean'||typeof token!=='string'||! /^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]{1,200}\]$/.test(token))
      return res.status(400).json({message:'Invalid device token.'});
    if(enabled) await pool.query('INSERT INTO push_devices(token,user_id) VALUES($1,$2) ON CONFLICT(token) DO UPDATE SET user_id=excluded.user_id',[token,req.user.id]);
    else await pool.query('DELETE FROM push_devices WHERE token=$1 AND user_id=$2',[token,req.user.id]);
    res.json({success:true});
  } catch(error){next(error);}
});

router.get('/jobs/push',async(req,res,next)=>{
  if(!process.env.CRON_SECRET || req.headers.authorization!=='Bearer '+process.env.CRON_SECRET) return res.status(401).json({message:'Unauthorized'});
  try {
    // The lease keeps overlapping invocations from sending the same batch.
    const {rows}=await pool.query(`WITH batch AS (
      SELECT j.notification_id,j.token FROM push_jobs j
      JOIN push_devices d ON d.token=j.token AND d.user_id=j.user_id
      JOIN users u ON u.id=j.user_id AND u.notifications_enabled
      WHERE NOT j.done AND j.attempts<8 AND j.due_at<=now()
      ORDER BY j.due_at LIMIT 20 FOR UPDATE OF j SKIP LOCKED
    ) UPDATE push_jobs j SET attempts=attempts+1,due_at=now()+interval '5 minutes'
      FROM batch b WHERE j.notification_id=b.notification_id AND j.token=b.token
      RETURNING j.notification_id,j.token,j.ticket`);
    async function expo(path,body){
      const response=await fetch('https://exp.host/--/api/v2/push/'+path,{
        method:'POST',headers:{'Content-Type':'application/json',...(process.env.EXPO_ACCESS_TOKEN?{Authorization:'Bearer '+process.env.EXPO_ACCESS_TOKEN}:{})},
        body:JSON.stringify(body),signal:AbortSignal.timeout(7000)});
      if(!response.ok) throw new Error('Push service unavailable');
      return (await response.json()).data;
    }
    const pending=rows.filter(row=>!row.ticket);
    const sent=pending.length?await expo('send',pending.map(row=>({to:row.token,title:'FarmConnect',body:'Open FarmConnect for a booking update.',channelId:'bookings',sound:'default'}))):[];
    const checks=rows.filter(row=>row.ticket);
    const receipts=checks.length?await expo('getReceipts',{ids:checks.map(row=>row.ticket)}):{};
    for(const [index,row] of [...pending,...checks].entries()){
      const result=row.ticket?receipts[row.ticket]:sent[index];
      if(!result)continue;
      if(result.details?.error==='DeviceNotRegistered'){
        await pool.query('DELETE FROM push_devices WHERE token=$1',[row.token]);continue;
      }
      if(result.status==='error' && result.details?.error!=='MessageRateExceeded'){
        await pool.query('UPDATE push_jobs SET done=true WHERE notification_id=$1 AND token=$2',[row.notification_id,row.token]);
        console.error('push_delivery_failed',row.notification_id,result.details?.error||'unknown');
      }
      if(result.status==='ok'){
        await pool.query(`UPDATE push_jobs SET ticket=$1,done=$2,attempts=0,due_at=now()+interval '15 minutes'
          WHERE token=$3 AND notification_id=$4`,[row.ticket||result.id,Boolean(row.ticket),row.token,row.notification_id]);
      }
    }
    res.json({processed:rows.length});
  }catch(error){next(error);}
});
module.exports=router;
