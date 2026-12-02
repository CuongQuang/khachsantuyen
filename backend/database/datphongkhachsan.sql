CREATE DATABASE IF NOT EXISTS quang_tuyen_hotel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE quang_tuyen_hotel;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(20),
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS room_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  capacity INT NOT NULL DEFAULT 2,
  base_price DECIMAL(12,2) NOT NULL,
  amenities VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_number VARCHAR(20) NOT NULL UNIQUE,
  room_type_id INT NOT NULL,
  floor_number INT DEFAULT 1,
  status ENUM('available','maintenance') NOT NULL DEFAULT 'available',
  image_url TEXT,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rooms_type FOREIGN KEY (room_type_id) REFERENCES room_types(id)
);
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(30) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  room_id INT NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  guests INT NOT NULL DEFAULT 1,
  total_price DECIMAL(12,2) NOT NULL,
  status ENUM('pending','confirmed','cancelled','rejected','completed') NOT NULL DEFAULT 'pending',
  note VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_bookings_room FOREIGN KEY (room_id) REFERENCES rooms(id),
  INDEX idx_booking_dates (room_id, check_in, check_out, status)
);
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  amount DECIMAL(12,2) NOT NULL,
  method ENUM('cash','bank_transfer','at_hotel') NOT NULL DEFAULT 'at_hotel',
  status ENUM('unpaid','paid','refunded') NOT NULL DEFAULT 'unpaid',
  paid_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(id)
);

INSERT INTO room_types (id,name,description,capacity,base_price,amenities) VALUES
(1,'Phong Standard','Phong tieu chuan, day du tien nghi co ban.',2,650000,'Wi-Fi, Dieu hoa, TV, Nuoc suoi'),
(2,'Phong Deluxe','Phong rong, noi that hien dai va view dep.',2,950000,'Wi-Fi, Dieu hoa, TV, Minibar, Ban lam viec'),
(3,'Phong Family','Phong gia dinh, phu hop nhom nho.',4,1350000,'Wi-Fi, Dieu hoa, TV, Minibar, 2 giuong')
ON DUPLICATE KEY UPDATE name=VALUES(name);

INSERT INTO rooms (room_number,room_type_id,floor_number,status,image_url,description) VALUES
('101',1,1,'available','https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000','Phong Standard tang 1'),
('102',1,1,'available','https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000','Phong Standard tang 1'),
('201',2,2,'available','https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000','Phong Deluxe tang 2'),
('202',2,2,'available','https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000','Phong Deluxe tang 2'),
('301',3,3,'available','https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000','Phong Family tang 3')
ON DUPLICATE KEY UPDATE room_number=VALUES(room_number);

-- Tai khoan Admin mau se duoc Backend tao tu dong bang bcrypt khi khoi dong.
