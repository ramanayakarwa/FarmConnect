const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');
const {mutation}=require('../src/utils/bookingWorkflow');
const {quote}=require('../src/utils/pricing');
const {coordinates}=require('../src/utils/location');
const {assertAvailable}=require('../src/utils/reservations');
test('workflow: ordered completion/payment/feedback with role and duplicate checks',()=>{
 let b={id:1,farmer_id:1,owner_id:2,status:'work_started',total_amount:100,payment_status:'pending'};
 const p={id:2,role:'provider'},f={id:1,role:'farmer'};
 assert.throws(()=>mutation(b,p,{status:'accepted'}));assert.throws(()=>mutation(b,f,{status:'completed'}));assert.throws(()=>mutation(b,p,{payment_status:'paid'}));
 b={...b,...mutation(b,p,{status:'completed'})};assert.throws(()=>mutation(b,f,{payment_status:'paid'}));
 b={...b,...mutation(b,p,{payment_status:'paid'})};assert.throws(()=>mutation(b,p,{payment_status:'paid'}));
 b={...b,...mutation(b,f,{feedback_rating:5,feedback_text:'Good'})};assert.throws(()=>mutation(b,f,{feedback_rating:3}));
});
test('quotes reject invalid/past dates and distinguish inclusive days from acreage',()=>{
 assert.equal(quote({price:100,pricing_type:'per_day'},'2099-01-01','2099-01-02',5),200);
 assert.equal(quote({price:100,pricing_type:'per_acre'},'2099-01-01','2099-01-02',5),500);
 assert.throws(()=>quote({price:100,pricing_type:'per_day'},'2099-02-30','2099-03-03',5));
 assert.throws(()=>quote({price:100,pricing_type:'per_day'},'2000-01-01','2000-01-02',5));
});
test('coordinates accept zero, reject partial and out-of-range values',()=>{
 assert.deepEqual(coordinates(0,0),{latitude:0,longitude:0});assert.deepEqual(coordinates(null,null),{latitude:null,longitude:null});
 assert.throws(()=>coordinates(19,null));assert.throws(()=>coordinates('abc',70));assert.throws(()=>coordinates(91,10));
});
test('PostgreSQL engine: repeat migrations, revisions, backward guard and overlap boundaries',async()=>{
 const db=new PGlite();try{
 await db.exec(fs.readFileSync(path.join(__dirname,'../src/database/schema.sql'),'utf8'));
 for(let repeat=0;repeat<2;repeat++)for(const file of fs.readdirSync(path.join(__dirname,'../migrations')).sort())await db.exec(fs.readFileSync(path.join(__dirname,'../migrations',file),'utf8'));
 await db.exec(`INSERT INTO users(id,name,email,password,role) VALUES(1,'Farmer','f@test.com','test','farmer'),(2,'Provider','p@test.com','test','provider');
 INSERT INTO equipment(id,name,owner_id,price) VALUES(1,'Tractor',2,100);
 INSERT INTO bookings(id,farmer_id,equipment_id,start_date,end_date,status) VALUES(1,1,1,'2099-01-10','2099-01-12','pending');`);
 await assertAvailable(db,1,'2099-01-10','2099-01-12');
 await db.exec("UPDATE bookings SET status='accepted' WHERE id=1");
 for(const dates of [['2099-01-09','2099-01-10'],['2099-01-12','2099-01-13'],['2099-01-01','2099-01-31']])await assert.rejects(assertAvailable(db,1,...dates),e=>e.status===409);
 await assertAvailable(db,1,'2099-01-13','2099-01-14');await assertAvailable(db,1,'2099-01-10','2099-01-12',1);
 await db.exec("UPDATE bookings SET status='on_the_way' WHERE id=1; UPDATE bookings SET status='arrived' WHERE id=1; UPDATE bookings SET status='work_started' WHERE id=1");
 await assert.rejects(db.exec("UPDATE bookings SET status='accepted' WHERE id=1"));
 const {rows}=await db.query('SELECT status,service_status,revision FROM bookings WHERE id=1');
 assert.equal(rows[0].status,'work_started');assert.equal(rows[0].service_status,'work_started');assert.equal(rows[0].revision,4);
 await db.exec("INSERT INTO bookings(id,farmer_id,equipment_id,start_date,end_date,status) VALUES(2,1,1,'2099-02-01','2099-02-02','pending'); UPDATE bookings SET status='cancelled' WHERE id=2");
 await assertAvailable(db,1,'2099-02-01','2099-02-02');
 }finally{await db.close();}
});

test('hourly billing uses IST and minute precision',()=>{
 const e={price:120,pricing_type:'per_hour'}, d='2099-06-01';
 assert.equal(quote(e,d,d,2,'08:15','09:45'),180);
 assert.throws(()=>quote(e,d,d,2,'12:00','11:00'));
 assert.throws(()=>quote(e,d,'2099-06-02',2,'08:00','12:00'));
 assert.throws(()=>quote({...e,pricing_type:'per_day'},d,d,2,'08:00','12:00'));
});
