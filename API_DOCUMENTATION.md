# API Documentation - Library Management System

## Base URL
```
http://localhost:8000
```

## Authentication
Tất cả endpoints (trừ login/register) yêu cầu JWT token trong header:
```
Authorization: Bearer {your_jwt_token}
```

## Endpoints

### 1. Authentication

#### Login
```http
POST /api/login
Content-Type: application/json

{
  "username": "string",
  "password": "string"
}
```

**Response Success (200):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "bearer"
}
```

**Response Error (401):**
```json
{
  "error": "Invalid credentials"
}
```

#### Register
```http
POST /api/register
Content-Type: application/json

{
  "username": "string",
  "password": "string", 
  "email": "string",
  "role": "user" | "admin"
}
```

**Response Success (201):**
```json
{
  "message": "User registered",
  "user_id": "uuid-string",
  "username": "string",
  "role": "user"
}
```

**Response Error (400):**
```json
{
  "error": "Username already exists"
}
```

### 2. Book Operations

#### Search Books
```http
GET /api/search?q={search_query}
Authorization: Bearer {token}
```

**Parameters:**
- `q` (required): Search query string

**Response Success (200):**
```json
[
  {
    "_id": "mongodb_object_id",
    "title": "Book Title",
    "author": "Author Name", 
    "genre": "Genre",
    "isbn": "ISBN123456789",
    "quantity": 5,
    "available": 3
  }
]
```

**Response Error (400):**
```json
{
  "error": "Missing search query"
}
```

#### Get All Books (Admin Only)
```http
GET /api/books
Authorization: Bearer {token}
```

**Response Success (200):**
```json
[
  {
    "_id": "mongodb_object_id",
    "book_id": "uuid-string",
    "title": "Book Title",
    "author": "Author Name",
    "genre": "Genre", 
    "isbn": "ISBN123456789",
    "quantity": 5,
    "available": 3,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
]
```

#### Add Book (Admin Only)
```http
POST /api/books
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "string",
  "author": "string",
  "genre": "string", 
  "isbn": "string",
  "quantity": 10
}
```

**Response Success (201):**
```json
{
  "message": "Book added",
  "book_id": "uuid-string",
  "title": "Book Title"
}
```

#### Update Book (Admin Only)
```http
PUT /api/books/{book_id}
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "string",
  "author": "string", 
  "genre": "string",
  "isbn": "string",
  "quantity": 10
}
```

**Response Success (200):**
```json
{
  "message": "Book updated",
  "book_id": "uuid-string"
}
```

#### Delete Book (Admin Only)
```http
DELETE /api/books/{book_id}
Authorization: Bearer {token}
```

**Response Success (200):**
```json
{
  "message": "Book deleted",
  "book_id": "uuid-string"
}
```

### 3. User Operations

#### Borrow Book
```http
POST /api/borrow/{book_id}
Authorization: Bearer {token}
```

**Response Success (200):**
```json
{
  "message": "Book borrowed successfully",
  "book_id": "uuid-string",
  "user_id": "uuid-string", 
  "title": "Book Title",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

**Response Error (400):**
```json
{
  "error": "No available copies"
}
```

**Response Error (404):**
```json
{
  "error": "Book not found"
}
```

#### Return Book
```http
POST /api/return/{book_id}
Authorization: Bearer {token}
```

**Response Success (200):**
```json
{
  "message": "Book returned successfully",
  "book_id": "uuid-string",
  "user_id": "uuid-string",
  "title": "Book Title", 
  "timestamp": "2024-01-01T00:00:00Z"
}
```

**Response Error (400):**
```json
{
  "error": "Already fully returned or invalid book"
}
```

#### Get User's Borrowed Books
```http
GET /api/user/borrowed-books
Authorization: Bearer {token}
```

**Response Success (200):**
```json
[
  {
    "_id": "mongodb_object_id",
    "title": "Book Title",
    "author": "Author Name",
    "genre": "Genre",
    "isbn": "ISBN123456789", 
    "quantity_available": 5,
    "borrowed_count": 1
  }
]
```

### 4. Admin Operations

#### Get All Users (Admin Only)
```http
GET /api/users
Authorization: Bearer {token}
```

**Response Success (200):**
```json
[
  {
    "_id": "mongodb_object_id",
    "user_id": "uuid-string",
    "username": "username",
    "email": "email@example.com",
    "role": "user"
  }
]
```

#### Get Borrowing History (Admin Only)
```http
GET /api/logs
Authorization: Bearer {token}
```

**Response Success (200):**
```json
[
  {
    "_id": "mongodb_object_id",
    "user_id": "uuid-string",
    "book_id": "uuid-string", 
    "activity": "borrowed",
    "timestamp": "2024-01-01T00:00:00Z"
  }
]
```

#### Get User's Borrow History (Admin Only)
```http
GET /api/users/{user_id}/borrows
Authorization: Bearer {token}
```

**Response Success (200):**
```json
[
  {
    "_id": "mongodb_object_id",
    "user_id": "uuid-string",
    "book_id": "uuid-string",
    "activity": "borrowed",
    "timestamp": "2024-01-01T00:00:00Z"
  }
]
```

### 5. Utility Endpoints

#### Initialize Sample Data
```http
GET /init-sample-data
```

**Response Success (200):**
```json
{
  "message": "Sample data initialized"
}
```

#### Get Books Count (Admin Only)
```http
GET /api/books/count
Authorization: Bearer {token}
```

**Response Success (200):**
```json
{
  "total_books": 150
}
```

## Error Codes

| Code | Description |
|------|-------------|
| 200 | OK - Request successful |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Invalid input data |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource not found |
| 500 | Internal Server Error - Server error |

## Error Response Format
```json
{
  "error": "Error message description"
}
```

## JWT Token Structure

**Header:**
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

**Payload:**
```json
{
  "sub": "username",
  "role": "user",
  "user_id": "uuid-string",
  "exp": 1234567890
}
```

**Token Expiry:** 30 minutes

## Rate Limiting
Currently no rate limiting implemented. Consider adding for production use.

## CORS Configuration
```javascript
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
```

## Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  user_id: String,        // UUID
  username: String,       // Unique
  password: String,       // Bcrypt hashed
  email: String,
  role: String,           // "user" | "admin"
  created_at: Date,
  updated_at: Date
}
```

### Books Collection  
```javascript
{
  _id: ObjectId,
  book_id: String,        // UUID
  title: String,
  author: String,
  genre: String,
  isbn: String,
  quantity: Number,       // Total copies
  available: Number,      // Available copies
  created_at: Date,
  updated_at: Date
}
```

### Logs Collection
```javascript
{
  _id: ObjectId,
  user_id: String,        // User UUID
  book_id: String,        // Book UUID  
  activity: String,       // "borrowed" | "returned"
  timestamp: Date
}
```

## Example Usage

### JavaScript/Fetch
```javascript
// Login
const loginResponse = await fetch('http://localhost:8000/api/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    username: 'user1',
    password: 'password123'
  })
});

const { access_token } = await loginResponse.json();

// Search books
const searchResponse = await fetch('http://localhost:8000/api/search?q=python', {
  headers: {
    'Authorization': `Bearer ${access_token}`
  }
});

const books = await searchResponse.json();

// Borrow book
const borrowResponse = await fetch(`http://localhost:8000/api/borrow/${bookId}`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${access_token}`
  }
});
```

### cURL Examples

```bash
# Login
curl -X POST http://localhost:8000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"user1","password":"password123"}'

# Search books
curl -X GET "http://localhost:8000/api/search?q=python" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Borrow book
curl -X POST http://localhost:8000/api/borrow/book-id-here \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Return book
curl -X POST http://localhost:8000/api/return/book-id-here \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Testing

### Test Data
Use `/init-sample-data` endpoint to populate database with:
- Admin account: `admin1` / `adminpass`
- 10+ sample books
- Sample users

### Manual Testing
1. Register new user account
2. Login to get JWT token
3. Search for books
4. Borrow a book
5. Check borrowed books list
6. Return the book
7. Verify book is removed from borrowed list

## Security Considerations

1. **JWT Security**: Tokens expire after 30 minutes
2. **Password Hashing**: Using bcrypt for password storage
3. **Input Validation**: All inputs validated on server side
4. **CORS**: Configured for specific origins
5. **Role-based Access**: Admin endpoints protected by role checking

## Performance Notes

1. **Database Indexing**: Consider adding indexes on frequently queried fields
2. **Caching**: No caching implemented currently
3. **Pagination**: Not implemented for large datasets
4. **Connection Pooling**: MongoDB connection pooling handled by PyMongo

## Future Enhancements

1. **Rate Limiting**: Implement request rate limiting
2. **Caching**: Add Redis caching layer
3. **Pagination**: Add pagination for large result sets
4. **Search Enhancement**: Full-text search with MongoDB text indexes
5. **File Upload**: Support for book cover images
6. **Email Notifications**: Send notifications for due dates
7. **Audit Logging**: Enhanced logging for security auditing
