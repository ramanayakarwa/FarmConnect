// All reservation writers must first lock the same equipment row.
async function assertAvailable(client, equipmentId, start, end, exceptId=0) {
 const result=await client.query(`SELECT id FROM bookings WHERE equipment_id=$1
 AND id<>$4 AND status IN ('accepted','on_the_way','arrived','work_started','completed')
 AND start_date <= $3::date AND end_date >= $2::date LIMIT 1`,[equipmentId,start,end,exceptId]);
 if(result.rows.length) throw Object.assign(new Error('Equipment is already reserved for these dates. Choose other dates.'),{status:409});
}
module.exports={assertAvailable};
