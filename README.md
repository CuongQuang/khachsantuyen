# QUANG TUYEN HOTEL

Website dat phong khach san full-stack: React + Node.js/Express + MySQL.

## Yeu cau
- Node.js 20 hoac moi hon
- MySQL 8.x va MySQL Workbench
- VS Code

## 1. Tao database
1. Mo MySQL Workbench, ket noi MySQL local.
2. Mo file `backend/database/quang_tuyen_hotel.sql` va chay toan bo script.
3. Script tao database `quang_tuyen_hotel`, cac bang mau va tai khoan admin.

Tai khoan admin mau:
- Email: `admin@quangtuyenhotel.vn`
- Mat khau: `Admin@123`

Doi mat khau mau truoc khi dua len mang that.

## 2. Chay Backend
Mo terminal tai thu muc `backend`:
```bash
npm install
```
Tao file `.env` tu `.env.example`, sua `DB_PASSWORD` theo mat khau MySQL cua ban.
```bash
npm run dev
```
Backend mac dinh: http://localhost:5000
Kiem tra: http://localhost:5000/api/health

## 3. Chay Frontend
Mo terminal thu hai tai thu muc `frontend`:
```bash
npm install
npm run dev
```
Mo dia chi Vite hien ra (mac dinh http://localhost:5173).

## 4. Tai khoan User
Dang ky tai khoan moi tai trang Dang ky. Khong co chuc nang tu dang ky Admin.

## 5. Chuc nang
- User: dang ky/dang nhap, xem/tim phong, dat phong, xem va huy don cua minh.
- Admin: dashboard, CRUD phong va loai phong, xem khach hang, cap nhat trang thai don, cap nhat thanh toan.
- He thong kiem tra ngay hop le, phong trung lich va tinh tong tien theo so dem.

## 6. Cau truc
- `frontend`: React giao dien User va Admin.
- `backend`: REST API, xac thuc JWT, phan quyen va truy van MySQL.
- `backend/database`: script tao database va du lieu mau.

## Luu y
- Frontend khong ket noi truc tiep MySQL. Moi thao tac di qua Backend API.
- Day la ban MVP phuc vu hoc tap. Thanh toan hien la cap nhat trang thai thu cong tu Admin, chua ket noi cong thanh toan that.
- Truoc khi trien khai cong khai can doi JWT_SECRET, mat khau admin, cau hinh HTTPS, gioi han request va chinh sach bao mat.
