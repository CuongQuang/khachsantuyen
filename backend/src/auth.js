import jwt from 'jsonwebtoken';
export function auth(req,res,next){
  const header=req.headers.authorization;
  if(!header?.startsWith('Bearer ')) return res.status(401).json({message:'Vui long dang nhap.'});
  try { req.user=jwt.verify(header.slice(7),process.env.JWT_SECRET || 'dev_secret_change_me'); next(); }
  catch { return res.status(401).json({message:'Phien dang nhap khong hop le.'}); }
}
export function adminOnly(req,res,next){
  if(req.user?.role!=='admin') return res.status(403).json({message:'Ban khong co quyen truy cap.'});
  next();
}
