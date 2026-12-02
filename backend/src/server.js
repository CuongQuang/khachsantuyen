import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import pool from './db.js';
import {auth,adminOnly} from './auth.js';
dotenv.config();
const app=express();
app.use(cors({origin:process.env.FRONTEND_URL || 'http://localhost:5173'}));
app.use(express.json());
const asyncRoute=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const tokenFor=u=>jwt.sign({id:u.id,role:u.role,email:u.email},process.env.JWT_SECRET || 'dev_secret_change_me',{expiresIn:'1d'});
const dateOK=(a,b)=>a && b && /^\d{4}-\d{2}-\d{2}$/.test(a) && /^\d{4}-\d{2}-\d{2}$/.test(b) && b>a;

app.get('/api/health',(req,res)=>res.json({message:'Quang Tuyen Hotel API dang hoat dong.'}));

app.post('/api/auth/register',asyncRoute(async(req,res)=>{
 const {full_name,email,phone,password}=req.body;
 if(!full_name||!email||!password||password.length<6) return res.status(400).json({message:'Nhap ho ten, email va mat khau tu 6 ky tu.'});
 const [exists]=await pool.query('SELECT id FROM users WHERE email=?',[email]);
 if(exists.length) return res.status(409).json({message:'Email da duoc su dung.'});
 const hash=await bcrypt.hash(password,10);
 const [r]=await pool.query('INSERT INTO users(full_name,email,phone,password_hash,role) VALUES(?,?,?,?,\'user\')',[full_name,email,phone||null,hash]);
 const user={id:r.insertId,full_name,email,phone,role:'user'};
 res.status(201).json({token:tokenFor(user),user});
}));
app.post('/api/auth/login',asyncRoute(async(req,res)=>{
 const {email,password}=req.body;
 const [rows]=await pool.query('SELECT * FROM users WHERE email=?',[email]);
 if(!rows.length || !(await bcrypt.compare(password||'',rows[0].password_hash))) return res.status(401).json({message:'Email hoac mat khau khong dung.'});
 const u=rows[0],user={id:u.id,full_name:u.full_name,email:u.email,phone:u.phone,role:u.role};
 res.json({token:tokenFor(user),user});
}));
app.get('/api/auth/me',auth,asyncRoute(async(req,res)=>{
 const [rows]=await pool.query('SELECT id,full_name,email,phone,role FROM users WHERE id=?',[req.user.id]);
 if(!rows.length) return res.status(404).json({message:'Khong tim thay tai khoan.'}); res.json(rows[0]);
}));

app.get('/api/room-types',asyncRoute(async(req,res)=>{const [rows]=await pool.query('SELECT * FROM room_types ORDER BY base_price');res.json(rows);}));
app.get('/api/rooms',asyncRoute(async(req,res)=>{
 const {check_in,check_out,type_id}=req.query;
 let sql=`SELECT r.id,r.room_number,r.room_type_id,r.floor_number,r.status,r.image_url,r.description,
 t.name AS type_name,t.description AS type_description,t.capacity,t.base_price,t.amenities,
 CASE WHEN r.status='maintenance' THEN 0 ELSE 1 END AS bookable
 FROM rooms r JOIN room_types t ON r.room_type_id=t.id WHERE 1=1`;
 const args=[];
 if(type_id){sql+=' AND r.room_type_id=?';args.push(type_id);}
 if(check_in && check_out && dateOK(check_in,check_out)){
  sql+=` AND r.status='available' AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.room_id=r.id AND b.status IN ('pending','confirmed') AND b.check_in < ? AND b.check_out > ?)`;
  args.push(check_out,check_in);
 } else {sql+=" AND r.status='available'";}
 sql+=' ORDER BY t.base_price,r.room_number'; const [rows]=await pool.query(sql,args);res.json(rows);
}));
app.get('/api/rooms/:id',asyncRoute(async(req,res)=>{const [rows]=await pool.query('SELECT r.*,t.name AS type_name,t.capacity,t.base_price,t.amenities FROM rooms r JOIN room_types t ON r.room_type_id=t.id WHERE r.id=?',[req.params.id]);if(!rows.length)return res.status(404).json({message:'Khong tim thay phong.'});res.json(rows[0]);}));

app.post('/api/bookings',auth,asyncRoute(async(req,res)=>{
 const {room_id,check_in,check_out,guests,note}=req.body;
 if(!room_id||!dateOK(check_in,check_out)) return res.status(400).json({message:'Ngay nhan phong va ngay tra phong khong hop le.'});
 const connection=await pool.getConnection();
 try{
  await connection.beginTransaction();
  const [rooms]=await connection.query('SELECT r.id,r.status,t.base_price,t.capacity FROM rooms r JOIN room_types t ON r.room_type_id=t.id WHERE r.id=? FOR UPDATE',[room_id]);
  if(!rooms.length||rooms[0].status!=='available') throw new Error('Phong khong kha dung.');
  const room=rooms[0]; if(Number(guests||1)>room.capacity) throw new Error('So khach vuot qua suc chua cua phong.');
  const [busy]=await connection.query("SELECT id FROM bookings WHERE room_id=? AND status IN ('pending','confirmed') AND check_in < ? AND check_out > ?",[room_id,check_out,check_in]);
  if(busy.length) throw new Error('Phong da co nguoi dat trong khoang ngay nay.');
  const nights=Math.round((new Date(check_out+'T00:00:00')-new Date(check_in+'T00:00:00'))/86400000);
  const total=Number(room.base_price)*nights;
  const code='QT'+Date.now().toString().slice(-8)+crypto.randomBytes(2).toString('hex').toUpperCase();
  const [result]=await connection.query("INSERT INTO bookings(booking_code,user_id,room_id,check_in,check_out,guests,total_price,note) VALUES(?,?,?,?,?,?,?,?)",[code,req.user.id,room_id,check_in,check_out,guests||1,total,note||null]);
  await connection.query("INSERT INTO payments(booking_id,amount,method,status) VALUES(?,?, 'at_hotel','unpaid')",[result.insertId,total]);
  await connection.commit();res.status(201).json({message:'Dat phong thanh cong. Don dang cho khach san xac nhan.',booking_code:code,total_price:total});
 }catch(e){await connection.rollback();throw e;}finally{connection.release();}
}));
app.get('/api/bookings/my',auth,asyncRoute(async(req,res)=>{const [rows]=await pool.query(`SELECT b.*,r.room_number,t.name AS room_type,p.status AS payment_status FROM bookings b JOIN rooms r ON b.room_id=r.id JOIN room_types t ON r.room_type_id=t.id LEFT JOIN payments p ON p.booking_id=b.id WHERE b.user_id=? ORDER BY b.created_at DESC`,[req.user.id]);res.json(rows);}));
app.patch('/api/bookings/:id/cancel',auth,asyncRoute(async(req,res)=>{const [r]=await pool.query("UPDATE bookings SET status='cancelled' WHERE id=? AND user_id=? AND status='pending'",[req.params.id,req.user.id]);if(!r.affectedRows)return res.status(400).json({message:'Chi co the huy don dang cho xac nhan.'});res.json({message:'Da huy don dat phong.'});}));

app.get('/api/admin/dashboard',auth,adminOnly,asyncRoute(async(req,res)=>{
 const [[rooms]]=await pool.query('SELECT COUNT(*) total_rooms, SUM(status=\'available\') available_rooms FROM rooms');
 const [[bookings]]=await pool.query("SELECT COUNT(*) total_bookings,SUM(status='pending') pending_bookings,SUM(status='confirmed') confirmed_bookings FROM bookings");
 const [[customers]]=await pool.query("SELECT COUNT(*) total_customers FROM users WHERE role='user'");
 const [[revenue]]=await pool.query("SELECT COALESCE(SUM(amount),0) revenue FROM payments WHERE status='paid'");
 res.json({...rooms,...bookings,...customers,...revenue});
}));
app.get('/api/admin/room-types',auth,adminOnly,asyncRoute(async(req,res)=>{const [rows]=await pool.query('SELECT * FROM room_types ORDER BY id');res.json(rows);}));
app.post('/api/admin/room-types',auth,adminOnly,asyncRoute(async(req,res)=>{const {name,description,capacity,base_price,amenities}=req.body;if(!name||!capacity||!base_price)return res.status(400).json({message:'Nhap ten, suc chua va gia phong.'});const [r]=await pool.query('INSERT INTO room_types(name,description,capacity,base_price,amenities) VALUES(?,?,?,?,?)',[name,description||null,capacity,base_price,amenities||null]);res.status(201).json({id:r.insertId,message:'Da them loai phong.'});}));
app.put('/api/admin/room-types/:id',auth,adminOnly,asyncRoute(async(req,res)=>{const {name,description,capacity,base_price,amenities}=req.body;await pool.query('UPDATE room_types SET name=?,description=?,capacity=?,base_price=?,amenities=? WHERE id=?',[name,description||null,capacity,base_price,amenities||null,req.params.id]);res.json({message:'Da cap nhat loai phong.'});}));
app.delete('/api/admin/room-types/:id',auth,adminOnly,asyncRoute(async(req,res)=>{const [used]=await pool.query('SELECT id FROM rooms WHERE room_type_id=? LIMIT 1',[req.params.id]);if(used.length)return res.status(400).json({message:'Loai phong dang duoc su dung. Hay chuyen phong sang loai khac truoc.'});const [r]=await pool.query('DELETE FROM room_types WHERE id=?',[req.params.id]);if(!r.affectedRows)return res.status(404).json({message:'Khong tim thay loai phong.'});res.json({message:'Da xoa loai phong.'});}));
app.get('/api/admin/rooms',auth,adminOnly,asyncRoute(async(req,res)=>{const [rows]=await pool.query('SELECT r.*,t.name AS type_name,t.base_price,t.capacity FROM rooms r JOIN room_types t ON r.room_type_id=t.id ORDER BY r.room_number');res.json(rows);}));
app.post('/api/admin/rooms',auth,adminOnly,asyncRoute(async(req,res)=>{const {room_number,room_type_id,floor_number,status,image_url,description}=req.body;if(!room_number||!room_type_id)return res.status(400).json({message:'Nhap so phong va loai phong.'});const [r]=await pool.query('INSERT INTO rooms(room_number,room_type_id,floor_number,status,image_url,description) VALUES(?,?,?,?,?,?)',[room_number,room_type_id,floor_number||1,status||'available',image_url||null,description||null]);res.status(201).json({id:r.insertId,message:'Da them phong.'});}));
app.put('/api/admin/rooms/:id',auth,adminOnly,asyncRoute(async(req,res)=>{const {room_number,room_type_id,floor_number,status,image_url,description}=req.body;await pool.query('UPDATE rooms SET room_number=?,room_type_id=?,floor_number=?,status=?,image_url=?,description=? WHERE id=?',[room_number,room_type_id,floor_number,status,image_url||null,description||null,req.params.id]);res.json({message:'Da cap nhat phong.'});}));
app.delete('/api/admin/rooms/:id',auth,adminOnly,asyncRoute(async(req,res)=>{const [used]=await pool.query('SELECT id FROM bookings WHERE room_id=? LIMIT 1',[req.params.id]);if(used.length)return res.status(400).json({message:'Phong da co lich su dat, hay chuyen sang bao tri thay vi xoa.'});const [r]=await pool.query('DELETE FROM rooms WHERE id=?',[req.params.id]);if(!r.affectedRows)return res.status(404).json({message:'Khong tim thay phong.'});res.json({message:'Da xoa phong.'});}));
app.get('/api/admin/bookings',auth,adminOnly,asyncRoute(async(req,res)=>{const [rows]=await pool.query(`SELECT b.*,u.full_name,u.email,u.phone,r.room_number,t.name AS room_type,p.status AS payment_status,p.method AS payment_method FROM bookings b JOIN users u ON b.user_id=u.id JOIN rooms r ON b.room_id=r.id JOIN room_types t ON r.room_type_id=t.id LEFT JOIN payments p ON p.booking_id=b.id ORDER BY b.created_at DESC`);res.json(rows);}));
app.patch('/api/admin/bookings/:id/status',auth,adminOnly,asyncRoute(async(req,res)=>{const allowed=['pending','confirmed','cancelled','rejected','completed'];const {status}=req.body;if(!allowed.includes(status))return res.status(400).json({message:'Trang thai khong hop le.'});const [r]=await pool.query('UPDATE bookings SET status=? WHERE id=?',[status,req.params.id]);if(!r.affectedRows)return res.status(404).json({message:'Khong tim thay don.'});res.json({message:'Da cap nhat trang thai don.'});}));
app.get('/api/admin/customers',auth,adminOnly,asyncRoute(async(req,res)=>{const [rows]=await pool.query("SELECT u.id,u.full_name,u.email,u.phone,u.created_at,COUNT(b.id) booking_count FROM users u LEFT JOIN bookings b ON b.user_id=u.id WHERE u.role='user' GROUP BY u.id ORDER BY u.created_at DESC");res.json(rows);}));
app.get('/api/admin/payments',auth,adminOnly,asyncRoute(async(req,res)=>{const [rows]=await pool.query('SELECT p.*,b.booking_code,u.full_name FROM payments p JOIN bookings b ON p.booking_id=b.id JOIN users u ON b.user_id=u.id ORDER BY p.created_at DESC');res.json(rows);}));
app.patch('/api/admin/payments/:id/status',auth,adminOnly,asyncRoute(async(req,res)=>{const {status}=req.body;if(!['unpaid','paid','refunded'].includes(status))return res.status(400).json({message:'Trang thai thanh toan khong hop le.'});await pool.query('UPDATE payments SET status=?,paid_at=IF(?=\'paid\',NOW(),NULL) WHERE id=?',[status,status,req.params.id]);res.json({message:'Da cap nhat thanh toan.'});}));

app.use((err,req,res,next)=>{console.error(err);if(err.code==='ER_DUP_ENTRY')return res.status(409).json({message:'Du lieu bi trung (email hoac so phong).'});res.status(500).json({message:err.message||'Loi may chu.'});});
const port=process.env.PORT||5000;
async function ensureAdmin(){
 const email='admin@quangtuyenhotel.vn';
 const [rows]=await pool.query('SELECT id FROM users WHERE email=?',[email]);
 if(!rows.length){
  const hash=await bcrypt.hash('Admin@123',10);
  await pool.query("INSERT INTO users(full_name,email,phone,password_hash,role) VALUES(?,?,?,?, 'admin')",['Quan tri vien',email,'0900000000',hash]);
  console.log('Da tao tai khoan Admin mau: admin@quangtuyenhotel.vn');
 }
}
ensureAdmin().then(()=>app.listen(port,()=>console.log(`Quang Tuyen Hotel API: http://localhost:${port}`))).catch(err=>{console.error('Khong the khoi tao Admin:',err);process.exit(1);});
