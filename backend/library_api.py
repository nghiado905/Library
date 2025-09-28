from flask import Flask, request, jsonify, make_response
from models import User, Book, Admin
from sample_book import sample_books
from pymongo import MongoClient
import jwt
from datetime import datetime, timedelta
import functools
from flask_cors import CORS

app = Flask(__name__)  # Chỉ giữ một instance
CORS(app, resources={
    r"/init-sample-data": {
        "origins": "http://localhost:3000",
        "methods": ["GET", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    },
    r"/api/*": {
        "origins": "http://localhost:3000",
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# Kết nối MongoDB
client = MongoClient('mongodb://localhost:27017/')
db = client['library_management']
users_collection = db['users']
books_collection = db['books']
logs_collection = db['logs']

# JWT config
SECRET_KEY = "00c1e95156209c432d2dfb876c3af50a1d895d1dae6204e49e7425cdbc5f78a2"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Middleware xác thực JWT
def require_auth(role=None):
    def decorator(f):
        @functools.wraps(f)
        def decorated_function(*args, **kwargs):
            auth_header = request.headers.get('Authorization')
            if not auth_header or not auth_header.startswith('Bearer '):
                return jsonify({"error": "Missing or invalid Authorization header"}), 401
            token = auth_header.split(' ')[1]
            try:
                payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
                current_user = {
                    "username": payload.get("sub"),
                    "role": payload.get("role"),
                    "user_id": payload.get("user_id")
                }
                if role and current_user["role"] != role:
                    return jsonify({"error": f"{role.capitalize()} access required"}), 403
                request.current_user = current_user
                return f(*args, **kwargs)
            except jwt.ExpiredSignatureError:
                return jsonify({"error": "Token expired"}), 401
            except jwt.InvalidTokenError:
                return jsonify({"error": "Invalid token"}), 401
        return decorated_function
    return decorator

# Thêm endpoint tìm kiếm sách
@app.route("/api/search", methods=["GET"])
@require_auth()
def search_books():
    """Tìm kiếm sách dựa trên tiêu đề"""
    query = request.args.get("q", "")
    print(f"Received query: {query}")  # Thêm dòng này để debug
    
    if not query:
        return jsonify({"error": "Missing search query"}), 400
    
    books = list(books_collection.find({"title": {"$regex": query, "$options": "i"}}))
    for book in books:
        book["_id"] = str(book["_id"])
        print(book)
    return jsonify(books), 200

@app.route("/api/user/borrowed-books", methods=["GET"])
@require_auth("user")
def get_borrowed_books():
    """Lấy danh sách sách đang được mượn của người dùng hiện tại"""
    user_id = request.current_user["user_id"]
    
    # Lấy tất cả logs của user này
    all_logs = list(logs_collection.find({
        "user_id": user_id,
        "activity": {"$in": ["borrowed", "returned"]}
    }).sort("timestamp", 1))  # Sắp xếp theo thời gian
    
    # Tính toán sách hiện đang được mượn
    book_status = {}  # book_id -> số lần mượn - số lần trả
    
    for log in all_logs:
        book_id = log["book_id"]
        if book_id not in book_status:
            book_status[book_id] = 0
            
        if log["activity"] == "borrowed":
            book_status[book_id] += 1
        elif log["activity"] == "returned":
            book_status[book_id] -= 1
    
    # Lấy danh sách book_id đang được mượn (status > 0)
    currently_borrowed_book_ids = [
        book_id for book_id, status in book_status.items() 
        if status > 0
    ]
    
    # Lấy thông tin chi tiết của các sách đang được mượn
    if currently_borrowed_book_ids:
        # Query by domain key 'book_id' (not Mongo _id)
        books = list(books_collection.find({"book_id": {"$in": currently_borrowed_book_ids}}))
        for book in books:
            book["_id"] = str(book["_id"])
            book["quantity_available"] = book.get("available", 0)
            # borrowed_count keyed by book_id
            book["borrowed_count"] = book_status.get(book.get("book_id"), 0)
    else:
        books = []
    
    return jsonify(books), 200

# Các endpoint hiện có
@app.route("/api/register", methods=["POST"])
def register():
    """Đăng ký user hoặc admin"""
    data = request.get_json()
    if not data or not all(k in data for k in ["username", "password", "email"]):
        return jsonify({"error": "Missing required fields"}), 400
    existing_user = users_collection.find_one({"username": data["username"]})
    if existing_user:
        return jsonify({"error": "Username already exists"}), 400
    role = data.get("role", "user")
    if role not in ["user", "admin"]:
        return jsonify({"error": "Invalid role"}), 400
    user = User(data["username"], data["password"], data["email"], role)
    result = user.save_to_db()
    return jsonify(result), 201

@app.route("/api/login", methods=["POST"])
def login():
    """Đăng nhập và trả về JWT token"""
    data = request.get_json()
    if not data or not all(k in data for k in ["username", "password"]):
        return jsonify({"error": "Missing required fields"}), 400
    user = User.find_by_username(data["username"])
    if not user or not user.authenticate(data["password"]):
        return jsonify({"error": "Invalid credentials"}), 401
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = jwt.encode({
        "sub": user.username,
        "role": user.role,
        "user_id": user.user_id,
        "exp": datetime.utcnow() + access_token_expires
    }, SECRET_KEY, algorithm=ALGORITHM)
    return jsonify({"access_token": access_token, "token_type": "bearer"}), 200

@app.route("/api/borrow/<book_id>", methods=["POST"])
@require_auth("user")
def borrow_book(book_id):
    """Mượn sách (chỉ user)"""
    book_doc = Book.find_by_id(book_id)
    if not book_doc:
        return jsonify({"error": "Book not found"}), 404
    if book_doc.get("available", 0) <= 0:
        return jsonify({"error": "No available copies"}), 400
    
    book_instance = Book(book_doc['title'], book_doc['author'], book_doc['genre'], book_doc['isbn'], book_doc['quantity'])
    book_instance.book_id = book_id
    result = book_instance.borrow_book(request.current_user["user_id"])
    return jsonify(result), 200 if result.get("message", "").startswith("Book borrowed") else 400

@app.route("/api/return/<book_id>", methods=["POST"])
@require_auth("user")
def return_book(book_id):
    """Trả sách (chỉ user)"""
    book_doc = Book.find_by_id(book_id)
    if not book_doc:
        return jsonify({"error": "Book not found"}), 404
    
    book_instance = Book(book_doc['title'], book_doc['author'], book_doc['genre'], book_doc['isbn'], book_doc['quantity'])
    book_instance.book_id = book_id
    result = book_instance.return_book(request.current_user["user_id"])
    return jsonify(result), 200 if result.get("message", "").startswith("Book returned") else 400

@app.route("/api/books", methods=["POST"])
@require_auth("admin")
def add_book():
    """Thêm sách mới (chỉ admin)"""
    data = request.get_json()
    if not data or not all(k in data for k in ["title", "author", "genre", "isbn", "quantity"]):
        return jsonify({"error": "Missing required fields"}), 400
    admin = Admin(request.current_user["username"], "", request.current_user["user_id"])
    result = admin.add_book(data["title"], data["author"], data["genre"], data["isbn"], data["quantity"])
    return jsonify(result), 201

@app.route("/api/books/<book_id>", methods=["PUT"])
@require_auth("admin")
def update_book(book_id):
    """Cập nhật sách (chỉ admin)"""
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400
    admin = Admin(request.current_user["username"], "", request.current_user["user_id"])
    result = admin.update_book(
        book_id,
        data.get("title"),
        data.get("author"),
        data.get("genre"),
        data.get("isbn"),
        data.get("quantity")
    )
    return jsonify(result), 200

@app.route("/api/books/<book_id>", methods=["DELETE"])
@require_auth("admin")
def delete_book(book_id):
    """Xóa sách (chỉ admin)"""
    admin = Admin(request.current_user["username"], "", request.current_user["user_id"])
    result = admin.delete_book(book_id)
    return jsonify(result), 200

@app.route("/api/books/count", methods=["GET"])
@require_auth("admin")
def get_books_count():
    """Xem số lượng sách (chỉ admin)"""
    count = books_collection.count_documents({})
    return jsonify({"total_books": count}), 200

@app.route("/api/books", methods=["GET"])
@require_auth("admin")
def get_all_books():
    """Xem thông tin tất cả sách (chỉ admin)"""
    books = list(books_collection.find())
    for book in books:
        book["_id"] = str(book["_id"])  # Chuyển ObjectId sang str
    return jsonify(books), 200

@app.route("/api/users", methods=["GET"])
@require_auth("admin")
def get_all_users():
    """Xem danh sách user (chỉ admin)"""
    users = list(users_collection.find())
    for user in users:
        user["_id"] = str(user["_id"])
        del user["password"]  # Ẩn password
    return jsonify(users), 200

@app.route("/api/users/<user_id>/borrows", methods=["GET"])
@require_auth("admin")
def get_user_borrows(user_id):
    """Xem lịch sử mượn/trả của một user (chỉ admin)"""
    logs = list(logs_collection.find({"user_id": user_id, "activity": {"$regex": "borrowed|returned", "$options": "i"}}))
    for log in logs:
        log["_id"] = str(log["_id"])
    return jsonify(logs), 200

@app.route("/api/logs", methods=["GET"])
@require_auth("admin")
def get_borrowing_history():
    """Xem lịch sử mượn/trả tổng quát (chỉ admin)"""
    admin = Admin(request.current_user["username"], "", request.current_user["user_id"])
    history = admin.view_borrowing_history()
    for log in history:
        log["_id"] = str(log["_id"])
    return jsonify(history), 200

@app.route("/init-sample-data", methods=["GET"])
def init_sample_data():
    """Khởi tạo dữ liệu mẫu"""
    if books_collection.count_documents({}) == 0:
        admin_instance = Admin("admin1", "adminpass", "admin@example.com")
        admin_instance.save_to_db()
        for book in sample_books:
            admin_instance.add_book(book['title'], book['author'], book['genre'], book['isbn'], book['quantity'])
    return jsonify({"message": "Sample data initialized"}), 200

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)
