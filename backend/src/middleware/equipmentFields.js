module.exports=(req,res,next)=>{
 const b=req.body||{};
 for(const key of ['name','category','description','image','location','district','state','model']) {
  if(b[key]!==undefined && (typeof b[key]!=='string'||b[key].length>(key==='description'?5000:key==='image'?500:100)))return res.status(400).json({success:false,message:`Invalid ${key}.`});
 }
 if(b.price!==undefined&&(!Number.isFinite(Number(b.price))||Number(b.price)<=0||Number(b.price)>=1e8))return res.status(400).json({success:false,message:'Invalid rental rate.'});
 if(b.horsepower!=null&&b.horsepower!==''&&(!Number.isFinite(Number(b.horsepower))||Number(b.horsepower)<=0||Number(b.horsepower)>999999))return res.status(400).json({success:false,message:'Invalid horsepower.'});
 for(const key of ['availability','operator_included']) if(b[key]!==undefined&&typeof b[key]!=='boolean')return res.status(400).json({success:false,message:`${key} must be true or false.`});
 if(b.image && !/^https:\/\//i.test(b.image))return res.status(400).json({success:false,message:'Use an HTTPS image URL.'});
 next();
};
