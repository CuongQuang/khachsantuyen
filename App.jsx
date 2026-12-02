
import React, { useEffect, useState } from "react";
import "./styles.css";

const API = "http://localhost:5000/api";

async function request(url, options = {}) {
    const token = localStorage.getItem("qt_token");

    const response = await fetch(API + url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Có lỗi xảy ra");
    }

    return data;
}

function money(value) {
    return Number(value || 0).toLocaleString("vi-VN") + " VNĐ";
}

function App() {
    const [user, setUser] = useState(
        JSON.parse(localStorage.getItem("qt_user") || "null")
    );

    const [page, setPage] = useState("home");
    const [rooms, setRooms] = useState([]);
    const [roomTypes, setRoomTypes] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [bookings, setBookings] = useState([]);

    const [dashboard, setDashboard] = useState({});
    const [adminRooms, setAdminRooms] = useState([]);
    const [adminBookings, setAdminBookings] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [payments, setPayments] = useState([]);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const [authMode, setAuthMode] = useState("login");

    const [auth, setAuth] = useState({
        full_name: "",
        email: "",
        phone: "",
        password: ""
    });

    const [search, setSearch] = useState({
        check_in: "",
        check_out: "",
        type_id: ""
    });

    const [booking, setBooking] = useState({
        check_in: "",
        check_out: "",
        guests: 1,
        note: ""
    });

    const [roomForm, setRoomForm] = useState({
        room_number: "",
        room_type_id: "",
        floor_number: 1,
        status: "available",
        image_url: "",
        description: ""
    });

    const isAdmin = user?.role === "admin";

    useEffect(() => {
        loadRooms();
        loadRoomTypes();

        if (user) {
            request("/auth/me")
                .then(data => {
                    setUser(data);
                    localStorage.setItem("qt_user", JSON.stringify(data));
                })
                .catch(() => logout());
        }
    }, []);

    useEffect(() => {
        if (page === "my-bookings") loadMyBookings();

        if (page === "admin-dashboard") loadDashboard();
        if (page === "admin-rooms") loadAdminRooms();
        if (page === "admin-bookings") loadAdminBookings();
        if (page === "admin-customers") loadCustomers();
        if (page === "admin-payments") loadPayments();
    }, [page]);

    function notifyError(error) {
        setError(error.message || "Có lỗi xảy ra");
        setMessage("");
    }

    async function loadRooms(params = {}) {
        try {
            const query = new URLSearchParams(params).toString();
            const data = await request("/rooms" + (query ? "?" + query : ""));
            setRooms(data);
        } catch (e) {
            notifyError(e);
        }
    }

    async function loadRoomTypes() {
        try {
            setRoomTypes(await request("/room-types"));
        } catch (e) {
            notifyError(e);
        }
    }

    async function searchRooms(e) {
        e.preventDefault();
        await loadRooms(search);
        setPage("rooms");
    }

    async function loginOrRegister(e) {
        e.preventDefault();

        try {
            const endpoint = authMode === "login"
                ? "/auth/login"
                : "/auth/register";

            const data = await request(endpoint, {
                method: "POST",
                body: JSON.stringify(auth)
            });

            localStorage.setItem("qt_token", data.token);
            localStorage.setItem("qt_user", JSON.stringify(data.user));

            setUser(data.user);
            setMessage("Đăng nhập thành công!");
            setError("");

            setPage(data.user.role === "admin"
                ? "admin-dashboard"
                : "home");

        } catch (e) {
            notifyError(e);
        }
    }

    function logout() {
        localStorage.removeItem("qt_token");
        localStorage.removeItem("qt_user");

        setUser(null);
        setPage("home");
        setMessage("Bạn đã đăng xuất.");
        setError("");
    }

    async function showRoom(room) {
        try {
            const data = await request("/rooms/" + room.id);
            setSelectedRoom(data);
            setPage("detail");
        } catch (e) {
            notifyError(e);
        }
    }

    async function bookRoom(e) {
        e.preventDefault();

        if (!user) {
            setPage("auth");
            setAuthMode("login");
            setMessage("Vui lòng đăng nhập trước khi đặt phòng.");
            return;
        }

        try {
            const data = await request("/bookings", {
                method: "POST",
                body: JSON.stringify({
                    room_id: selectedRoom.id,
                    ...booking
                })
            });

            setMessage(
                data.message +
                " Mã đặt phòng: " + data.booking_code +
                ". Tổng tiền: " + money(data.total_price)
            );

            setPage("my-bookings");
        } catch (e) {
            notifyError(e);
        }
    }

    async function loadMyBookings() {
        try {
            setBookings(await request("/bookings/my"));
        } catch (e) {
            notifyError(e);
        }
    }

    async function cancelBooking(id) {
        if (!window.confirm("Bạn có chắc muốn hủy đơn này?")) return;

        try {
            const data = await request("/bookings/" + id + "/cancel", {
                method: "PATCH"
            });

            setMessage(data.message);
            loadMyBookings();
        } catch (e) {
            notifyError(e);
        }
    }

    // ADMIN

    async function loadDashboard() {
        try {
            setDashboard(await request("/admin/dashboard"));
        } catch (e) {
            notifyError(e);
        }
    }

    async function loadAdminRooms() {
        try {
            setAdminRooms(await request("/admin/rooms"));
            setRoomTypes(await request("/admin/room-types"));
        } catch (e) {
            notifyError(e);
        }
    }

    async function loadAdminBookings() {
        try {
            setAdminBookings(await request("/admin/bookings"));
        } catch (e) {
            notifyError(e);
        }
    }

    async function loadCustomers() {
        try {
            setCustomers(await request("/admin/customers"));
        } catch (e) {
            notifyError(e);
        }
    }

    async function loadPayments() {
        try {
            setPayments(await request("/admin/payments"));
        } catch (e) {
            notifyError(e);
        }
    }

    async function addRoom(e) {
        e.preventDefault();

        try {
            const data = await request("/admin/rooms", {
                method: "POST",
                body: JSON.stringify(roomForm)
            });

            setMessage(data.message);

            setRoomForm({
                room_number: "",
                room_type_id: "",
                floor_number: 1,
                status: "available",
                image_url: "",
                description: ""
            });

            loadAdminRooms();
        } catch (e) {
            notifyError(e);
        }
    }

    async function updateBooking(id, status) {
        try {
            const data = await request(
                "/admin/bookings/" + id + "/status",
                {
                    method: "PATCH",
                    body: JSON.stringify({ status })
                }
            );

            setMessage(data.message);
            loadAdminBookings();
        } catch (e) {
            notifyError(e);
        }
    }

    async function updatePayment(id, status) {
        try {
            await request("/admin/payments/" + id + "/status", {
                method: "PATCH",
                body: JSON.stringify({ status })
            });

            setMessage("Đã cập nhật thanh toán.");
            loadPayments();
        } catch (e) {
            notifyError(e);
        }
    }

    // HEADER

    function Header() {
        return (
            <header className="navbar">
                <a className="brand" href="#" onClick={() => setPage("home")}>
                    QUANG TUYẾN <span>HOTEL</span>
                </a>

                <nav>
                    <a href="#" onClick={() => setPage("home")}>Trang chủ</a>
                    <a href="#" onClick={() => {
                        loadRooms();
                        setPage("rooms");
                    }}>Phòng nghỉ</a>

                    {user && !isAdmin && (
                        <a href="#" onClick={() => setPage("my-bookings")}>
                            Đặt phòng của tôi
                        </a>
                    )}

                    {isAdmin && (
                        <a href="#" onClick={() => setPage("admin-dashboard")}>
                            Quản trị
                        </a>
                    )}
                </nav>

                <div className="nav-actions">
                    {user ? (
                        <>
                            <span className="welcome">
                                Xin chào, {user.full_name}
                            </span>
                            <button className="btn btn-outline" onClick={logout}>
                                Đăng xuất
                            </button>
                        </>
                    ) : (
                        <>
                            <button className="btn btn-outline" onClick={() => {
                                setAuthMode("login");
                                setPage("auth");
                            }}>
                                Đăng nhập
                            </button>

                            <button className="btn btn-gold" onClick={() => {
                                setAuthMode("register");
                                setPage("auth");
                            }}>
                                Đăng ký
                            </button>
                        </>
                    )}
                </div>
            </header>
        );
    }

    // THONG BAO

    function Alerts() {
        return (
            <div style={{ maxWidth: 1180, margin: "15px auto", padding: "0 20px" }}>
                {message && (
                    <div className="alert">
                        {message}
                        <button onClick={() => setMessage("")}> × </button>
                    </div>
                )}

                {error && (
                    <div className="alert">
                        {error}
                        <button onClick={() => setError("")}> × </button>
                    </div>
                )}
            </div>
        );
    }

    // DANH SACH PHONG

    function RoomList({ data }) {
        return (
            <div className="room-grid">
                {data.length === 0 ? (
                    <p className="empty">Hiện chưa có phòng phù hợp.</p>
                ) : (
                    data.map(room => (
                        <div className="room-card" key={room.id}>
                            <img
                                src={room.image_url || "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=900"}
                                alt="Phòng khách sạn"
                            />

                            <div className="room-card-body">
                                <div className="room-meta">
                                    <span>{room.type_name}</span>
                                    <span>Tầng {room.floor_number}</span>
                                </div>

                                <h3>Phòng {room.room_number}</h3>

                                <p>
                                    {room.description || room.type_description}
                                </p>

                                <div className="room-card-bottom">
                                    <strong>
                                        {money(room.base_price)}
                                        <small> / đêm</small>
                                    </strong>

                                    <button
                                        className="btn btn-primary"
                                        onClick={() => showRoom(room)}
                                    >
                                        Xem phòng
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        );
    }

    // TRANG CHU

    function Home() {
        return (
            <>
                <section className="hero">
                    <div className="hero-content">
                        <div className="eyebrow">
                            CHÀO MỪNG ĐẾN VỚI QUANG TUYẾN HOTEL
                        </div>

                        <h1>
                            Nơi kỳ nghỉ của bạn
                            <br />
                            <em>bắt đầu hoàn hảo</em>
                        </h1>

                        <p>
                            Tận hưởng không gian nghỉ dưỡng tiện nghi,
                            dịch vụ chu đáo và những trải nghiệm đáng nhớ
                            tại Quang Tuyến Hotel.
                        </p>

                        <button
                            className="btn btn-gold btn-large"
                            onClick={() => setPage("rooms")}
                        >
                            Khám phá phòng nghỉ
                        </button>
                    </div>
                </section>

                <section className="section">
                    <div className="page-heading">
                        <div className="eyebrow">ĐẶT PHÒNG TRỰC TUYẾN</div>
                        <h1>Tìm phòng phù hợp</h1>
                        <p>Lựa chọn thời gian nghỉ dưỡng của bạn.</p>
                    </div>

                    <form className="search-panel" onSubmit={searchRooms}>
                        <label>
                            Ngày nhận phòng
                            <input
                                type="date"
                                required
                                value={search.check_in}
                                onChange={e => setSearch({
                                    ...search,
                                    check_in: e.target.value
                                })}
                            />
                        </label>

                        <label>
                            Ngày trả phòng
                            <input
                                type="date"
                                required
                                min={search.check_in}
                                value={search.check_out}
                                onChange={e => setSearch({
                                    ...search,
                                    check_out: e.target.value
                                })}
                            />
                        </label>

                        <label>
                            Loại phòng
                            <select
                                value={search.type_id}
                                onChange={e => setSearch({
                                    ...search,
                                    type_id: e.target.value
                                })}
                            >
                                <option value="">Tất cả loại phòng</option>
                                {roomTypes.map(type => (
                                    <option key={type.id} value={type.id}>
                                        {type.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <button className="btn btn-primary btn-large">
                            Tìm phòng
                        </button>
                    </form>

                    <div className="page-heading">
                        <div className="eyebrow">KHÔNG GIAN NGHỈ DƯỠNG</div>
                        <h1>Phòng khách sạn</h1>
                    </div>

                    <RoomList data={rooms.slice(0, 3)} />
                </section>

                <section className="features">
                    <div>
                        <b>01 / TIỆN NGHI</b>
                        <h3>Không gian thoải mái</h3>
                        <p>Phòng nghỉ tiện nghi, phù hợp với nhu cầu lưu trú.</p>
                    </div>

                    <div>
                        <b>02 / LINH HOẠT</b>
                        <h3>Đặt phòng thuận tiện</h3>
                        <p>Tìm kiếm phòng theo ngày nhận và ngày trả.</p>
                    </div>

                    <div>
                        <b>03 / DỊCH VỤ</b>
                        <h3>Phục vụ chu đáo</h3>
                        <p>Mang đến trải nghiệm nghỉ dưỡng tốt nhất.</p>
                    </div>
                </section>
            </>
        );
    }

    // TRANG PHONG

    function RoomsPage() {
        return (
            <section className="section">
                <div className="page-heading">
                    <div className="eyebrow">QUANG TUYẾN HOTEL</div>
                    <h1>Danh sách phòng</h1>
                    <p>Lựa chọn căn phòng phù hợp với bạn.</p>
                </div>

                <form className="search-panel" onSubmit={searchRooms}>
                    <label>
                        Ngày nhận phòng
                        <input
                            type="date"
                            value={search.check_in}
                            onChange={e => setSearch({
                                ...search,
                                check_in: e.target.value
                            })}
                        />
                    </label>

                    <label>
                        Ngày trả phòng
                        <input
                            type="date"
                            value={search.check_out}
                            onChange={e => setSearch({
                                ...search,
                                check_out: e.target.value
                            })}
                        />
                    </label>

                    <label>
                        Loại phòng
                        <select
                            value={search.type_id}
                            onChange={e => setSearch({
                                ...search,
                                type_id: e.target.value
                            })}
                        >
                            <option value="">Tất cả</option>
                            {roomTypes.map(type => (
                                <option key={type.id} value={type.id}>
                                    {type.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <button className="btn btn-primary">Tìm kiếm</button>
                </form>

                <RoomList data={rooms} />
            </section>
        );
    }

    // CHI TIET PHONG

    function RoomDetail() {
        if (!selectedRoom) return null;

        return (
            <section className="section detail-layout">
                <div>
                    <img
                        className="detail-image"
                        src={selectedRoom.image_url || "https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1000"}
                        alt="Phòng khách sạn"
                    />

                    <div className="eyebrow">{selectedRoom.type_name}</div>

                    <h1>Phòng {selectedRoom.room_number}</h1>

                    <p>{selectedRoom.description || selectedRoom.type_description}</p>

                    <p>Sức chứa: {selectedRoom.capacity} khách</p>

                    <p>Tiện nghi: {selectedRoom.amenities}</p>

                    <button className="btn btn-outline" onClick={() => setPage("rooms")}>
                        Quay lại
                    </button>
                </div>

                <form className="booking-box" onSubmit={bookRoom}>
                    <h2>Đặt phòng</h2>

                    <div className="price">
                        {money(selectedRoom.base_price)}
                        <small> / đêm</small>
                    </div>

                    <label>
                        Ngày nhận phòng
                        <input
                            type="date"
                            required
                            min={new Date().toISOString().slice(0, 10)}
                            value={booking.check_in}
                            onChange={e => setBooking({
                                ...booking,
                                check_in: e.target.value
                            })}
                        />
                    </label>

                    <label>
                        Ngày trả phòng
                        <input
                            type="date"
                            required
                            min={booking.check_in}
                            value={booking.check_out}
                            onChange={e => setBooking({
                                ...booking,
                                check_out: e.target.value
                            })}
                        />
                    </label>

                    <label>
                        Số khách
                        <input
                            type="number"
                            min="1"
                            max={selectedRoom.capacity}
                            required
                            value={booking.guests}
                            onChange={e => setBooking({
                                ...booking,
                                guests: Number(e.target.value)
                            })}
                        />
                    </label>

                    <label>
                        Ghi chú
                        <textarea
                            value={booking.note}
                            onChange={e => setBooking({
                                ...booking,
                                note: e.target.value
                            })}
                        />
                    </label>

                    <button className="btn btn-gold btn-large full">
                        Xác nhận đặt phòng
                    </button>
                </form>
            </section>
        );
    }

    // DANG NHAP VA DANG KY

    function AuthPage() {
        return (
            <section className="auth-wrap">
                <form className="auth-card" onSubmit={loginOrRegister}>
                    <div className="eyebrow">QUANG TUYẾN HOTEL</div>

                    <h1>
                        {authMode === "login" ? "Đăng nhập" : "Đăng ký"}
                    </h1>

                    {authMode === "register" && (
                        <>
                            <label>
                                Họ và tên
                                <input
                                    required
                                    value={auth.full_name}
                                    onChange={e => setAuth({
                                        ...auth,
                                        full_name: e.target.value
                                    })}
                                />
                            </label>

                            <label>
                                Số điện thoại
                                <input
                                    value={auth.phone}
                                    onChange={e => setAuth({
                                        ...auth,
                                        phone: e.target.value
                                    })}
                                />
                            </label>
                        </>
                    )}

                    <label>
                        Email
                        <input
                            type="email"
                            required
                            value={auth.email}
                            onChange={e => setAuth({
                                ...auth,
                                email: e.target.value
                            })}
                        />
                    </label>

                    <label>
                        Mật khẩu
                        <input
                            type="password"
                            required
                            minLength="6"
                            value={auth.password}
                            onChange={e => setAuth({
                                ...auth,
                                password: e.target.value
                            })}
                        />
                    </label>

                    <button className="btn btn-primary btn-large full">
                        {authMode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
                    </button>

                    <p className="auth-bottom">
                        {authMode === "login"
                            ? "Chưa có tài khoản?"
                            : "Đã có tài khoản?"}

                        <a href="#" onClick={e => {
                            e.preventDefault();
                            setAuthMode(authMode === "login" ? "register" : "login");
                        }}>
                            {authMode === "login" ? " Đăng ký ngay" : " Đăng nhập"}
                        </a>
                    </p>
                </form>
            </section>
        );
    }

    // LICH SU DAT PHONG

    function MyBookings() {
        return (
            <section className="section">
                <div className="page-heading">
                    <h1>Đặt phòng của tôi</h1>
                </div>

                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Mã đặt phòng</th>
                                <th>Phòng</th>
                                <th>Ngày nhận</th>
                                <th>Ngày trả</th>
                                <th>Tổng tiền</th>
                                <th>Trạng thái</th>
                                <th>Thanh toán</th>
                                <th>Thao tác</th>
                            </tr>
                        </thead>

                        <tbody>
                            {bookings.map(b => (
                                <tr key={b.id}>
                                    <td>{b.booking_code}</td>
                                    <td>{b.room_type} - {b.room_number}</td>
                                    <td>{String(b.check_in).slice(0, 10)}</td>
                                    <td>{String(b.check_out).slice(0, 10)}</td>
                                    <td>{money(b.total_price)}</td>
                                    <td>{b.status}</td>
                                    <td>{b.payment_status}</td>
                                    <td>
                                        {b.status === "pending" && (
                                            <button
                                                className="btn btn-danger"
                                                onClick={() => cancelBooking(b.id)}
                                            >
                                                Hủy đơn
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {bookings.length === 0 && (
                        <p className="empty">Bạn chưa có đơn đặt phòng.</p>
                    )}
                </div>
            </section>
        );
    }

    // ADMIN

    function AdminLayout({ children }) {
        return (
            <div className="admin-layout">
                <aside className="admin-sidebar">
                    <b>QUANG TUYẾN</b>
                    <span>HOTEL ADMIN</span>

                    <a href="#" onClick={() => setPage("admin-dashboard")}>
                        Tổng quan
                    </a>

                    <a href="#" onClick={() => setPage("admin-rooms")}>
                        Quản lý phòng
                    </a>

                    <a href="#" onClick={() => setPage("admin-bookings")}>
                        Quản lý đặt phòng
                    </a>

                    <a href="#" onClick={() => setPage("admin-customers")}>
                        Khách hàng
                    </a>

                    <a href="#" onClick={() => setPage("admin-payments")}>
                        Thanh toán
                    </a>

                    <a href="#" onClick={() => setPage("home")}>
                        Trang khách hàng
                    </a>
                </aside>

                <div className="admin-content">
                    {children}
                </div>
            </div>
        );
    }

    function AdminDashboard() {
        const stats = [
            ["Tổng số phòng", dashboard.total_rooms],
            ["Phòng còn trống", dashboard.available_rooms],
            ["Tổng đơn đặt", dashboard.total_bookings],
            ["Đơn chờ xác nhận", dashboard.pending_bookings],
            ["Đơn đã xác nhận", dashboard.confirmed_bookings],
            ["Tổng khách hàng", dashboard.total_customers],
            ["Doanh thu", money(dashboard.revenue)]
        ];

        return (
            <AdminLayout>
                <div className="eyebrow">QUẢN TRỊ HỆ THỐNG</div>
                <h1>Tổng quan</h1>

                <div className="stats-grid">
                    {stats.map(([name, value]) => (
                        <div className="stat-card" key={name}>
                            <span>{name}</span>
                            <strong>{value ?? 0}</strong>
                        </div>
                    ))}
                </div>
            </AdminLayout>
        );
    }

    function AdminRooms() {
        return (
            <AdminLayout>
                <h1>Quản lý phòng</h1>

                <form className="admin-form" onSubmit={addRoom}>
                    <h3>Thêm phòng mới</h3>

                    <label>
                        Số phòng
                        <input
                            required
                            value={roomForm.room_number}
                            onChange={e => setRoomForm({
                                ...roomForm,
                                room_number: e.target.value
                            })}
                        />
                    </label>

                    <label>
                        Loại phòng
                        <select
                            required
                            value={roomForm.room_type_id}
                            onChange={e => setRoomForm({
                                ...roomForm,
                                room_type_id: e.target.value
                            })}
                        >
                            <option value="">Chọn loại phòng</option>
                            {roomTypes.map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Tầng
                        <input
                            type="number"
                            min="1"
                            value={roomForm.floor_number}
                            onChange={e => setRoomForm({
                                ...roomForm,
                                floor_number: Number(e.target.value)
                            })}
                        />
                    </label>

                    <label>
                        Trạng thái
                        <select
                            value={roomForm.status}
                            onChange={e => setRoomForm({
                                ...roomForm,
                                status: e.target.value
                            })}
                        >
                            <option value="available">Còn trống</option>
                            <option value="maintenance">Bảo trì</option>
                        </select>
                    </label>

                    <label className="wide">
                        Đường dẫn ảnh
                        <input
                            value={roomForm.image_url}
                            onChange={e => setRoomForm({
                                ...roomForm,
                                image_url: e.target.value
                            })}
                        />
                    </label>

                    <label className="wide">
                        Mô tả
                        <input
                            value={roomForm.description}
                            onChange={e => setRoomForm({
                                ...roomForm,
                                description: e.target.value
                            })}
                        />
                    </label>

                    <div className="form-actions wide">
                        <button className="btn btn-primary">
                            Thêm phòng
                        </button>
                    </div>
                </form>

                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Số phòng</th>
                                <th>Loại phòng</th>
                                <th>Tầng</th>
                                <th>Sức chứa</th>
                                <th>Giá phòng</th>
                                <th>Trạng thái</th>
                            </tr>
                        </thead>

                        <tbody>
                            {adminRooms.map(r => (
                                <tr key={r.id}>
                                    <td>{r.room_number}</td>
                                    <td>{r.type_name}</td>
                                    <td>{r.floor_number}</td>
                                    <td>{r.capacity}</td>
                                    <td>{money(r.base_price)}</td>
                                    <td>{r.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </AdminLayout>
        );
    }

    function AdminBookings() {
        return (
            <AdminLayout>
                <h1>Quản lý đặt phòng</h1>

                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Mã đơn</th>
                                <th>Khách hàng</th>
                                <th>Phòng</th>
                                <th>Ngày nhận</th>
                                <th>Ngày trả</th>
                                <th>Tổng tiền</th>
                                <th>Trạng thái</th>
                                <th>Cập nhật</th>
                            </tr>
                        </thead>

                        <tbody>
                            {adminBookings.map(b => (
                                <tr key={b.id}>
                                    <td>{b.booking_code}</td>
                                    <td>{b.full_name}</td>
                                    <td>{b.room_type} - {b.room_number}</td>
                                    <td>{String(b.check_in).slice(0, 10)}</td>
                                    <td>{String(b.check_out).slice(0, 10)}</td>
                                    <td>{money(b.total_price)}</td>
                                    <td>{b.status}</td>
                                    <td>
                                        <select
                                            value={b.status}
                                            onChange={e => updateBooking(b.id, e.target.value)}
                                        >
                                            <option value="pending">Chờ xác nhận</option>
                                            <option value="confirmed">Đã xác nhận</option>
                                            <option value="rejected">Từ chối</option>
                                            <option value="cancelled">Đã hủy</option>
                                            <option value="completed">Hoàn thành</option>
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </AdminLayout>
        );
    }

    function AdminCustomers() {
        return (
            <AdminLayout>
                <h1>Quản lý khách hàng</h1>

                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Họ tên</th>
                                <th>Email</th>
                                <th>Số điện thoại</th>
                                <th>Số đơn đặt</th>
                            </tr>
                        </thead>

                        <tbody>
                            {customers.map(c => (
                                <tr key={c.id}>
                                    <td>{c.full_name}</td>
                                    <td>{c.email}</td>
                                    <td>{c.phone}</td>
                                    <td>{c.booking_count}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </AdminLayout>
        );
    }

    function AdminPayments() {
        return (
            <AdminLayout>
                <h1>Quản lý thanh toán</h1>

                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Mã đặt phòng</th>
                                <th>Khách hàng</th>
                                <th>Số tiền</th>
                                <th>Phương thức</th>
                                <th>Trạng thái</th>
                                <th>Cập nhật</th>
                            </tr>
                        </thead>

                        <tbody>
                            {payments.map(p => (
                                <tr key={p.id}>
                                    <td>{p.booking_code}</td>
                                    <td>{p.full_name}</td>
                                    <td>{money(p.amount)}</td>
                                    <td>{p.method}</td>
                                    <td>{p.status}</td>
                                    <td>
                                        <select
                                            value={p.status}
                                            onChange={e => updatePayment(p.id, e.target.value)}
                                        >
                                            <option value="unpaid">Chưa thanh toán</option>
                                            <option value="paid">Đã thanh toán</option>
                                            <option value="refunded">Đã hoàn tiền</option>
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </AdminLayout>
        );
    }

    // HIEN THI GIAO DIEN

    let content;

    switch (page) {
        case "home":
            content = <Home />;
            break;

        case "rooms":
            content = <RoomsPage />;
            break;

        case "detail":
            content = <RoomDetail />;
            break;

        case "auth":
            content = <AuthPage />;
            break;

        case "my-bookings":
            content = user ? <MyBookings /> : <AuthPage />;
            break;

        case "admin-dashboard":
            content = isAdmin
                ? <AdminDashboard />
                : <p className="center">Bạn không có quyền truy cập.</p>;
            break;

        case "admin-rooms":
            content = isAdmin
                ? <AdminRooms />
                : <p className="center">Bạn không có quyền truy cập.</p>;
            break;

        case "admin-bookings":
            content = isAdmin
                ? <AdminBookings />
                : <p className="center">Bạn không có quyền truy cập.</p>;
            break;

        case "admin-customers":
            content = isAdmin
                ? <AdminCustomers />
                : <p className="center">Bạn không có quyền truy cập.</p>;
            break;

        case "admin-payments":
            content = isAdmin
                ? <AdminPayments />
                : <p className="center">Bạn không có quyền truy cập.</p>;
            break;

        default:
            content = <Home />;
    }

    return (
        <>
            <Header />
            <Alerts />

            {content}

            <footer className="footer">
                <div>
                    <b>QUANG TUYẾN HOTEL</b>
                    <p>Không gian nghỉ dưỡng dành cho bạn.</p>
                </div>

                <div>
                    © {new Date().getFullYear()} Quang Tuyến Hotel
                </div>
            </footer>
        </>
    );
}

export default App;
