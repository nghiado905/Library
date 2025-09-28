# Hệ thống Quản lý Thư viện (Library Management System)

## Tổng quan
Hệ thống quản lý thư viện được xây dựng với kiến trúc full-stack:
- **Backend**: Flask (Python) với MongoDB
- **Frontend**: Next.js/React với TypeScript và Tailwind CSS
- **Authentication**: JWT (JSON Web Token)
- **Database**: MongoDB với collections: users, books, logs

## Cấu trúc thư mục
```
Library/
├── backend/                    # Flask API server
│   ├── library_api.py         # Main API endpoints
│   ├── models.py              # Database models
│   ├── sample_book.py         # Sample data
│   └── __pycache__/
├── library-management/         # Next.js frontend application
│   ├── app/                   # Next.js app router
│   ├── components/            # React components
│   ├── lib/                   # Utility functions
│   └── public/                # Static assets
└── frontend/                 # Alternative frontend (development)
```

## Hướng dẫn Cài đặt và Chạy

### 1. Cài đặt Backend (Flask)

```bash
# Di chuyển đến thư mục backend
cd backend

# Cài đặt dependencies
pip install flask flask-cors pymongo bcrypt pyjwt

# Khởi động MongoDB (đảm bảo MongoDB đang chạy trên port 27017)
# Windows: mongod
# Linux/Mac: sudo systemctl start mongod

# Chạy Flask server
python library_api.py
```
Server sẽ chạy tại: `http://localhost:8000`

### 2. Cài đặt Frontend (Next.js)

```bash
# Di chuyển đến thư mục library-management
cd library-management

# Cài đặt dependencies
npm install

# Chạy development server
npm run dev
```
Ứng dụng sẽ chạy tại: `http://localhost:3000`

## Chức năng Hệ thống

### 1. Xác thực (Authentication)

#### Đăng nhập/Đăng ký
- **Endpoint**: `/api/login`, `/api/register`
- **Chức năng**:
  - Đăng ký tài khoản mới (User/Admin)
  - Đăng nhập với username/password
  - Tự động lưu JWT token vào localStorage
  - Phân quyền dựa trên role (user/admin)

#### Tài khoản mặc định
```
Admin: username="admin1", password="adminpass"
```

### 2. Chức năng User (Người dùng)

#### Tìm kiếm sách
- **Endpoint**: `GET /api/search?q={query}`
- **Chức năng**:
  - Tìm kiếm sách theo tiêu đề (regex, case-insensitive)
  - Hiển thị thông tin: title, author, genre, isbn, quantity
  - Kiểm tra số lượng có sẵn để mượn

#### Mượn sách
- **Endpoint**: `POST /api/borrow/{book_id}`
- **Chức năng**:
  - Kiểm tra số lượng sách có sẵn
  - Giảm quantity của sách trong database
  - Ghi log hoạt động "borrowed"
  - Cập nhật trạng thái người dùng

#### Xem sách đã mượn
- **Endpoint**: `GET /api/user/borrowed-books`
- **Chức năng**:
  - Hiển thị danh sách sách đang mượn
  - Tính toán dựa trên logs (borrowed - returned)
  - Chỉ hiển thị sách có status > 0

#### Trả sách
- **Endpoint**: `POST /api/return/{book_id}`
- **Chức năng**:
  - Kiểm tra người dùng có mượn sách này
  - Tăng quantity của sách trong database
  - Ghi log hoạt động "returned"
  - Cập nhật trạng thái người dùng

### 3. Chức năng Admin (Quản trị viên)

#### Quản lý sách
- **Endpoints**:
  - `GET /api/books` - Lấy danh sách tất cả sách
  - `POST /api/books` - Thêm sách mới
  - `PUT /api/books/{book_id}` - Cập nhật sách
  - `DELETE /api/books/{book_id}` - Xóa sách

#### Quản lý người dùng
- **Endpoint**: `GET /api/users`
- **Chức năng**:
  - Xem danh sách tất cả người dùng
  - Hiển thị thông tin: username, email, role
  - Ẩn password để bảo mật

#### Theo dõi hoạt động
- **Endpoint**: `GET /api/logs`
- **Chức năng**:
  - Xem lịch sử mượn/trả sách
  - Hiển thị thời gian và chi tiết hoạt động
  - Theo dõi hoạt động của từng user

## Cấu trúc Database

### Collection: users
```javascript
{
  _id: ObjectId,
  user_id: String,        // UUID
  username: String,       // Unique
  password: String,       // Bcrypt hashed
  email: String,
  role: String,           // "user" hoặc "admin"
  created_at: Date,
  updated_at: Date
}
```

### Collection: books
```javascript
{
  _id: ObjectId,
  book_id: String,        // UUID
  title: String,
  author: String,
  genre: String,
  isbn: String,
  quantity: Number,       // Tổng số lượng
  available: Number,      // Số lượng có sẵn (quantity - borrowed)
  created_at: Date,
  updated_at: Date
}
```

### Collection: logs
```javascript
{
  _id: ObjectId,
  user_id: String,        // UUID của user
  book_id: String,        // UUID của sách
  activity: String,       // "borrowed" hoặc "returned"
  timestamp: Date
}
```

## API Endpoints Chi tiết

### Authentication
```
POST /api/login
Body: { username, password }
Response: { access_token, token_type }

POST /api/register  
Body: { username, password, email, role }
Response: { message, user_id, username, role }
```

### User Operations
```
GET /api/search?q={query}
Headers: Authorization: Bearer {token}
Response: [{ _id, title, author, genre, isbn, quantity, available }]

POST /api/borrow/{book_id}
Headers: Authorization: Bearer {token}
Response: { message, book_id, user_id, title, timestamp }

POST /api/return/{book_id}
Headers: Authorization: Bearer {token}
Response: { message, book_id, user_id, title, timestamp }

GET /api/user/borrowed-books
Headers: Authorization: Bearer {token}
Response: [{ _id, title, author, genre, isbn, borrowed_count }]
```

### Admin Operations
```
GET /api/books
Headers: Authorization: Bearer {token}
Response: [{ _id, book_id, title, author, genre, isbn, quantity, available }]

POST /api/books
Headers: Authorization: Bearer {token}
Body: { title, author, genre, isbn, quantity }
Response: { message, book_id, title }

PUT /api/books/{book_id}
Headers: Authorization: Bearer {token}
Body: { title?, author?, genre?, isbn?, quantity? }
Response: { message, book_id }

DELETE /api/books/{book_id}
Headers: Authorization: Bearer {token}
Response: { message, book_id }

GET /api/users
Headers: Authorization: Bearer {token}
Response: [{ _id, user_id, username, email, role }]

GET /api/logs
Headers: Authorization: Bearer {token}
Response: [{ _id, user_id, activity, timestamp }]
```

### Utility
```
GET /init-sample-data
Response: { message }
```

## Luồng hoạt động

### 1. Luồng mượn sách (User)
```
1. User đăng nhập → Nhận JWT token
2. Tìm kiếm sách → GET /api/search?q={query}
3. Chọn sách muốn mượn → POST /api/borrow/{book_id}
4. Hệ thống kiểm tra:
   - User đã đăng nhập? (JWT validation)
   - Sách có tồn tại?
   - Còn quantity > 0?
5. Nếu hợp lệ:
   - Giảm quantity của sách
   - Ghi log "borrowed"
   - Trả về thông báo thành công
6. Sách xuất hiện trong "Sách của tôi"
```

### 2. Luồng trả sách (User)
```
1. User xem "Sách của tôi" → GET /api/user/borrowed-books
2. Chọn sách muốn trả → POST /api/return/{book_id}
3. Hệ thống kiểm tra:
   - User đã đăng nhập?
   - User có mượn sách này? (kiểm tra logs)
4. Nếu hợp lệ:
   - Tăng quantity của sách
   - Ghi log "returned"
   - Trả về thông báo thành công
5. Sách biến mất khỏi "Sách của tôi"
```

### 3. Luồng quản lý sách (Admin)
```
1. Admin đăng nhập → Nhận JWT token
2. Xem danh sách sách → GET /api/books
3. Thêm sách mới:
   - Nhập thông tin → POST /api/books
   - Hệ thống tạo book_id mới
   - Lưu vào database
4. Cập nhật sách:
   - Chọn sách → PUT /api/books/{book_id}
   - Cập nhật thông tin
5. Xóa sách:
   - Chọn sách → DELETE /api/books/{book_id}
   - Xóa khỏi database
```

## Bảo mật

### JWT Authentication
- Token có thời hạn 30 phút
- Mỗi request cần header: `Authorization: Bearer {token}`
- Token chứa: username, role, user_id, exp

### Password Security
- Mật khẩu được hash bằng bcrypt
- Không lưu plain text password

### Role-based Access
- User: chỉ có thể mượn/trả sách
- Admin: quản lý toàn bộ hệ thống

## Xử lý Lỗi

### Common Error Codes
```
400: Bad Request - Thiếu thông tin hoặc dữ liệu không hợp lệ
401: Unauthorized - Token không hợp lệ hoặc hết hạn
403: Forbidden - Không có quyền truy cập
404: Not Found - Không tìm thấy tài nguyên
500: Internal Server Error - Lỗi server
```

### Error Response Format
```javascript
{
  "error": "Error message description"
}
```

## Khởi tạo Dữ liệu Mẫu

### Cách 1: Tự động (Recommended)
Truy cập: `http://localhost:8000/init-sample-data`
- Tạo admin account: admin1/adminpass
- Thêm 10+ sách mẫu

### Cách 2: Thủ công
1. Đăng ký admin account
2. Đăng nhập với admin
3. Thêm sách qua giao diện

## Troubleshooting

### Lỗi thường gặp

#### 1. "MongoDB connection failed"
```
Giải pháp: Đảm bảo MongoDB đang chạy trên port 27017
```

#### 2. "Token expired"
```
Giải pháp: Đăng nhập lại để lấy token mới
```

#### 3. "Book not found"
```
Giải pháp: Kiểm tra book_id có đúng không
```

#### 4. "No available copies"
```
Giải pháp: Sách đã hết, không thể mượn thêm
```

### Logs Debug
Backend tự động in logs ra console:
- Request/Response details
- Database operations
- Error messages

## Phát triển thêm

### Tính năng có thể thêm
1. **Tìm kiếm nâng cao**: Theo author, genre, isbn
2. **Đặt hạn mượn**: Thời gian tối đa mượn sách
3. **Thông báo**: Email/SMS nhắc nhở trả sách
4. **Báo cáo**: Thống kê mượn/trả sách
5. **Upload ảnh**: Ảnh bìa sách
6. **Rating/Review**: Đánh giá sách
7. **Reservation**: Đặt trước sách
8. **Multi-language**: Hỗ trợ nhiều ngôn ngữ

### Cải thiện Performance
1. **Caching**: Redis cho session và data cache
2. **Database Indexing**: Tối ưu query MongoDB
3. **Pagination**: Phân trang cho danh sách lớn
4. **CDN**: Serve static files qua CDN

## Kết luận

Hệ thống quản lý thư viện này cung cấp đầy đủ các chức năng cơ bản cho một thư viện:
- ✅ Authentication & Authorization
- ✅ Book Management (CRUD)
- ✅ Borrow/Return System
- ✅ User Management
- ✅ Activity Tracking
- ✅ Responsive UI

Hệ thống có thể mở rộng và tùy chỉnh theo nhu cầu cụ thể của từng thư viện.
