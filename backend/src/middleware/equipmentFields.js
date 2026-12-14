module.exports=(req,res,next)=>{
 const b=req.body||{};
 for(const key of ['name','category','description','image','location','district','state','model']) {
  if(b[key]!==undefined && (typeof b[key]!=='string'||b[key].length>(key==='description'?5000:key==='image'?700023:100)))return res.status(400).json({success:false,message:`Invalid ${key}.`});
 }
 if(b.price!==undefined&&(!Number.isFinite(Number(b.price))||Number(b.price)<=0||Number(b.price)>=1e8))return res.status(400).json({success:false,message:'Invalid rental rate.'});
 if(b.horsepower!=null&&b.horsepower!==''&&(!Number.isFinite(Number(b.horsepower))||Number(b.horsepower)<=0||Number(b.horsepower)>999999))return res.status(400).json({success:false,message:'Invalid horsepower.'});
 for(const key of ['availability','operator_included']) if(b[key]!==undefined&&typeof b[key]!=='boolean')return res.status(400).json({success:false,message:`${key} must be true or false.`});
 if(typeof b.image==='string' && b.image.startsWith('data:image/jpeg;base64,')){
   const data=b.image.slice(23);
   const bytes=Buffer.from(data,'base64');
   if(data.length<=700000 && bytes.length>=4 && bytes.readUIntBE(0,3)===0xffd8ff && bytes.readUInt16BE(bytes.length-2)===0xffd9 && bytes.toString('base64')===data)return next();
   return res.status(400).json({success:false,message:'Invalid JPEG photo.'});
 }
 if(b.image && b.image.length>500)return res.status(400).json({success:false,message:'Image URL is too long.'});
 if(b.image && !/^https:\/\//i.test(b.image))return res.status(400).json({success:false,message:'Use an HTTPS image URL.'});
 next();
};
