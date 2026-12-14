const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {Pool,types}=require('pg');
const {randomUUID}=require('node:crypto');

// Use a disposable PostgreSQL database with permission to create a temporary schema.
test('PostgreSQL: concurrent HTTP approvals reserve an hourly slot once', {skip:!process.env.FARMCONNECT_TEST_DATABASE_URL}, async()=>{
  const connectionString=process.env.FARMCONNECT_TEST_DATABASE_URL;
  const schema='fc_test_'+randomUUID().replaceAll('-','');
  const setup=new Pool({connectionString});
  await setup.query('CREATE SCHEMA '+schema);
  types.setTypeParser(1082,v=>v);
  const pool=new Pool({connectionString,options:'-c search_path='+schema,max:8});
  let server;
  try {
    const base=path.resolve(__dirname,'..');
    await pool.query(fs.readFileSync(path.join(base,'src/database/schema.sql'),'utf8'));
    for(const f of fs.readdirSync(path.join(base,'migrations')).sort())await pool.query(fs.readFileSync(path.join(base,'migrations',f),'utf8'));
    await pool.query(`INSERT INTO users(id,name,email,role,password,privacy_version) VALUES(1,'Farmer','f@example.test','farmer','unused','2026-12-v1'),(2,'Provider','p@example.test','provider','unused','2026-12-v1');
      INSERT INTO equipment(id,name,owner_id,price,pricing_type) VALUES(1,'Tractor',2,200,'per_hour');`);
    process.env.JWT_SECRET=randomUUID();
    require.cache[require.resolve('../src/config/database')]={exports:pool};
    server=require('../server').listen(0,'127.0.0.1');
    await new Promise(r=>server.once('listening',r));
    const baseURL='http://127.0.0.1:'+server.address().port+'/api/bookings';
    const token=id=>require('jsonwebtoken').sign({id},process.env.JWT_SECRET);
    const request=(suffix,method,id,body)=>fetch(baseURL+suffix,{method,headers:{Authorization:'Bearer '+token(id),'Content-Type':'application/json'},body:JSON.stringify(body)});
    const draft={equipment_id:1,start_date:'2099-01-05',end_date:'2099-01-05',land_size:1,farm_location:'Farm',payment_method:'cash',payment_timing:'pay_later'};
    const reserve=async(from,to)=>{
      const res=await request('','POST',1,{...draft,start_time:from,end_time:to});
      assert.equal(res.status,201);return (await res.json()).data;
    };
    const a=await reserve('09:00','10:30'), b=await reserve('10:00','11:00');
    assert.equal(Number(a.total_amount),300);
    const approve=id=>request('/'+id,'PUT',2,{status:'accepted'});
    const results=await Promise.all([approve(a.id),approve(b.id)]);
    assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM bookings WHERE status='accepted'")).rows[0].n,1);
    assert.equal((await approve((await reserve('11:00','12:00')).id)).status,200);
  } finally {
    if(server)await new Promise(r=>server.close(r));
    await pool.end();
    await setup.query('DROP SCHEMA '+schema+' CASCADE');await setup.end();
  }
});
