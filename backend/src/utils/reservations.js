// All reservation writers must first lock the same equipment row.
async function assertAvailable(client, equipmentId, start, end, exceptId=0, from=null, to=null) {
 const result=await client.query(`SELECT id FROM bookings WHERE equipment_id=$1
 AND id<>$4 AND status IN ('accepted','on_the_way','arrived','work_started','completed')
 AND start_date + coalesce(start_time,'00:00'::time) <
     CASE WHEN $6::time IS NULL THEN ($3::date+1)::timestamp ELSE $3::date+$6::time END
 AND CASE WHEN end_time IS NULL THEN (end_date+1)::timestamp ELSE end_date+end_time END >
     $2::date+coalesce($5::time,'00:00'::time) LIMIT 1`,[equipmentId,start,end,exceptId,from,to]);
 if(result.rows.length) throw Object.assign(new Error('Equipment is already reserved for these dates. Choose other dates.'),{status:409});
}
module.exports={assertAvailable};
