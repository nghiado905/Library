import pymongo
from pymongo import MongoClient
from datetime import datetime
import bcrypt
import uuid

client = MongoClient('mongodb://localhost:27017/')
db = client['library_management']
users_collection = db['users']
books_collection = db['books']
logs_collection = db['logs']

books_collection.create_index([('title', 'text'), ('author', 'text'), ('genre', 'text')])

class User:
    def __init__(self, username, password, email, role='user'):
        self.user_id = str(uuid.uuid4())
        self.username = username
        self.password = self._hash_password(password)
        self.email = email
        self.role = role
        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def _hash_password(self, password):
        return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())

    def save_to_db(self):
        user_data = {
            'user_id': self.user_id,
            'username': self.username,
            'password': self.password,
            'email': self.email,
            'role': self.role,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }
        users_collection.insert_one(user_data)
        self._log_activity(f"User {self.username} (ID: {self.user_id}) registered")
        return {"message": "User registered", "user_id": self.user_id, "username": self.username, "role": self.role}

    def authenticate(self, password):
        user = users_collection.find_one({'username': self.username})
        if user and bcrypt.checkpw(password.encode('utf-8'), user['password']):
            self._log_activity(f"User {self.username} (ID: {self.user_id}) logged in")
            return True
        return False

    def _log_activity(self, activity):
        log_data = {
            'user_id': self.user_id,
            'activity': activity,
            'timestamp': datetime.now()
        }
        logs_collection.insert_one(log_data)

    @staticmethod
    def find_by_username(username):
        user = users_collection.find_one({'username': username})
        if user:
            return User(user['username'], '', user['email'], user['role'])
        return None

class Book:
    def __init__(self, title, author, genre, isbn, quantity):
        self.book_id = str(uuid.uuid4())
        self.title = title
        self.author = author
        self.genre = genre
        self.isbn = isbn
        self.quantity = quantity
        self.available = quantity
        self.created_at = datetime.now()
        self.updated_at = datetime.now()

    def save_to_db(self):
        """Lưu sách vào MongoDB"""
        book_data = {
            'book_id': self.book_id,
            'title': self.title,
            'author': self.author,
            'genre': self.genre,
            'isbn': self.isbn,
            'quantity': self.quantity,
            'available': self.available,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }
        books_collection.insert_one(book_data)
        return {"message": "Book added", "book_id": self.book_id, "title": self.title}

    def borrow_book(self, user_id):
        """Cho mượn sách nếu còn trong kho"""
        book = books_collection.find_one({'book_id': self.book_id})
        if book and book['available'] > 0:
            books_collection.update_one(
                {'book_id': self.book_id},
                {'$set': {'available': book['available'] - 1, 'updated_at': datetime.now()}}
            )
            log_entry = {
                'user_id': user_id,
                'book_id': self.book_id,
                'activity': 'borrowed',
                'timestamp': datetime.now()
            }
            logs_collection.insert_one(log_entry)
            return {
                "message": "Book borrowed successfully",
                "book_id": self.book_id,
                "user_id": user_id,
                "title": self.title,
                "timestamp": log_entry['timestamp']
            }
        return {"message": f"Cannot borrow book {self.book_id}: {self.title}. Not available or invalid book."}

    def return_book(self, user_id):
        """Xử lý trả sách"""
        book = books_collection.find_one({'book_id': self.book_id})
        if book and book['available'] < book['quantity']:
            books_collection.update_one(
                {'book_id': self.book_id},
                {'$set': {'available': book['available'] + 1, 'updated_at': datetime.now()}}
            )
            log_entry = {
                'user_id': user_id,
                'book_id': self.book_id,
                'activity': 'returned',
                'timestamp': datetime.now()
            }
            logs_collection.insert_one(log_entry)
            return {
                "message": "Book returned successfully",
                "book_id": self.book_id,
                "user_id": user_id,
                "title": self.title,
                "timestamp": log_entry['timestamp']
            }
        return {"message": f"Cannot return book {self.book_id}: {self.title}. Already fully returned or invalid book."}

    @staticmethod
    def search_books(query):
        results = books_collection.find({'$text': {'$search': query}})
        return list(results)

    @staticmethod
    def find_by_id(book_id):
        """Tìm sách theo ID"""
        return books_collection.find_one({'book_id': book_id})

class Admin(User):
    def __init__(self, username, password, email):
        super().__init__(username, password, email, role='admin')

    def add_book(self, title, author, genre, isbn, quantity):
        book = Book(title, author, genre, isbn, quantity)
        result = book.save_to_db()
        self._log_activity(f"Admin {self.username} (ID: {self.user_id}) added book {book.book_id}: {title}")
        return result

    def update_book(self, book_id, title=None, author=None, genre=None, isbn=None, quantity=None):
        updates = {'updated_at': datetime.now()}
        if title:
            updates['title'] = title
        if author:
            updates['author'] = author
        if genre:
            updates['genre'] = genre
        if isbn:
            updates['isbn'] = isbn
        if quantity is not None:
            book = Book.find_by_id(book_id)
            if book:
                updates['quantity'] = quantity
                updates['available'] = quantity - (book['quantity'] - book['available'])
        books_collection.update_one({'book_id': book_id}, {'$set': updates})
        self._log_activity(f"Admin {self.username} (ID: {self.user_id}) updated book ID: {book_id}")
        return {"message": "Book updated", "book_id": book_id}

    def delete_book(self, book_id):
        books_collection.delete_one({'book_id': book_id})
        self._log_activity(f"Admin {self.username} (ID: {self.user_id}) deleted book ID: {book_id}")
        return {"message": "Book deleted", "book_id": book_id}

    def view_borrowing_history(self):
        logs = logs_collection.find({'activity': {'$regex': 'borrowed|returned', '$options': 'i'}})
        return list(logs)