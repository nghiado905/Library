# Frontend Development Guide - Library Management System

## Công nghệ sử dụng
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **State Management**: React Context API
- **HTTP Client**: Fetch API
- **Icons**: Lucide React

## Cấu trúc Components

### 1. Authentication Components

#### AuthProvider (`components/auth-provider.tsx`)
```typescript
interface AuthContextType {
  user: User | null
  token: string | null
  login: (username: string, password: string) => Promise<boolean>
  register: (username: string, password: string, email: string, role?: string) => Promise<boolean>
  logout: () => void
  isLoading: boolean
}
```

**Chức năng:**
- Quản lý trạng thái authentication toàn cục
- Lưu trữ JWT token trong localStorage
- Decode token để lấy thông tin user
- Auto-login khi có token hợp lệ

**Sử dụng:**
```typescript
const { user, login, logout, isLoading } = useAuth()
```

#### LoginForm (`components/login-form.tsx`)
**Chức năng:**
- Form đăng nhập và đăng ký
- Validation input
- Hiển thị thông báo lỗi/thành công
- Tự động chuyển hướng sau khi đăng nhập

**Features:**
- Tabs: Login/Register
- Demo credentials hiển thị
- Role selection (User/Admin)
- Toast notifications

### 2. User Dashboard Components

#### UserDashboard (`components/user-dashboard.tsx`)
**Chức năng chính:**
- Tìm kiếm sách
- Mượn sách
- Xem sách đã mượn
- Trả sách

**State Management:**
```typescript
const [searchQuery, setSearchQuery] = useState("")
const [searchResults, setSearchResults] = useState<Book[]>([])
const [borrowedBooks, setBorrowedBooks] = useState<Book[]>([])
const [currentView, setCurrentView] = useState<"search" | "mybooks">("search")
```

**API Calls:**
```typescript
// Tìm kiếm sách
const searchBooks = async () => {
  const response = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`, {
    headers: getAuthHeaders()
  })
}

// Mượn sách
const borrowBook = async (bookId: string, title: string) => {
  const response = await fetch(`/api/borrow/${bookId}`, {
    method: "POST",
    headers: getAuthHeaders()
  })
}

// Trả sách
const returnBook = async (bookId: string, title: string) => {
  const response = await fetch(`/api/return/${bookId}`, {
    method: "POST", 
    headers: getAuthHeaders()
  })
}

// Lấy sách đã mượn
const loadBorrowedBooks = async () => {
  const response = await fetch("/api/user/borrowed-books", {
    headers: getAuthHeaders()
  })
}
```

### 3. Admin Dashboard Components

#### AdminDashboard (`components/admin-dashboard.tsx`)
**Chức năng chính:**
- Quản lý sách (CRUD)
- Quản lý người dùng
- Theo dõi hoạt động
- Thống kê

**Tabs:**
1. **Quản lý sách**: Hiển thị danh sách, Edit/Delete
2. **Thêm sách**: Form thêm sách mới
3. **Người dùng**: Danh sách users
4. **Hoạt động**: Logs mượn/trả sách

**State Management:**
```typescript
const [books, setBooks] = useState<Book[]>([])
const [users, setUsers] = useState<User[]>([])
const [logs, setLogs] = useState<Log[]>([])
const [newBook, setNewBook] = useState({...})
const [editingBook, setEditingBook] = useState<Book | null>(null)
```

## UI Components (shadcn/ui)

### Layout Components
```typescript
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
```

### Form Components
```typescript
// Input với validation
<Input
  id="username"
  type="text"
  value={loginData.username}
  onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
  required
  className="bg-input border-border"
/>

// Button với loading state
<Button type="submit" disabled={isLoading}>
  {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
</Button>
```

### Card Layout
```typescript
<Card className="border-border/50">
  <CardHeader>
    <CardTitle>Book Title</CardTitle>
    <CardDescription>Book details</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Content */}
  </CardContent>
</Card>
```

## Styling với Tailwind CSS

### Theme Colors
```css
/* Dark theme */
.bg-background     /* Main background */
.bg-card          /* Card background */
.text-foreground  /* Primary text */
.text-muted-foreground /* Secondary text */
.border-border    /* Border color */
```

### Layout Classes
```css
.min-h-screen     /* Full height */
.container        /* Max width container */
.mx-auto          /* Center horizontally */
.px-4 .py-8       /* Padding */
.grid .gap-4      /* Grid layout */
.md:grid-cols-2   /* Responsive grid */
```

### Component Styling
```css
.hover:shadow-lg  /* Hover effects */
.transition-shadow /* Smooth transitions */
.backdrop-blur-sm /* Glass effect */
.border-border/50 /* Semi-transparent borders */
```

## State Management Patterns

### 1. Local State với useState
```typescript
const [isLoading, setIsLoading] = useState(false)
const [error, setError] = useState("")
const [data, setData] = useState<DataType[]>([])
```

### 2. Context State cho Authentication
```typescript
const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Provider wraps entire app
<AuthProvider>
  <App />
</AuthProvider>

// Hook để sử dụng context
const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
```

### 3. Effect Hooks cho Side Effects
```typescript
// Load data khi component mount
useEffect(() => {
  loadBooks()
  loadUsers()
}, [])

// Load data khi tab thay đổi
useEffect(() => {
  if (currentView === "mybooks") {
    loadBorrowedBooks()
  }
}, [currentView])
```

## Error Handling

### 1. Try-Catch cho API Calls
```typescript
const searchBooks = async () => {
  setIsLoading(true)
  try {
    const response = await fetch(`/api/search?q=${searchQuery}`, {
      headers: getAuthHeaders()
    })
    
    if (response.ok) {
      const books = await response.json()
      setSearchResults(books)
    } else {
      toast({
        title: "Lỗi tìm kiếm",
        description: "Không thể tìm kiếm sách.",
        variant: "destructive"
      })
    }
  } catch (error) {
    toast({
      title: "Lỗi kết nối", 
      description: "Không thể kết nối đến server.",
      variant: "destructive"
    })
  } finally {
    setIsLoading(false)
  }
}
```

### 2. Toast Notifications
```typescript
import { useToast } from "@/hooks/use-toast"

const { toast } = useToast()

// Success toast
toast({
  title: "Mượn sách thành công",
  description: `Bạn đã mượn "${title}"`
})

// Error toast
toast({
  title: "Không thể mượn sách",
  description: error.error || "Sách không có sẵn",
  variant: "destructive"
})
```

## API Integration

### 1. Auth Headers Helper
```typescript
const getAuthHeaders = () => {
  const token = localStorage.getItem("token")
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  }
}
```

### 2. API Response Handling
```typescript
const handleApiResponse = async (response: Response) => {
  if (response.ok) {
    return await response.json()
  } else {
    const error = await response.json()
    throw new Error(error.error || "API request failed")
  }
}
```

### 3. TypeScript Interfaces
```typescript
interface Book {
  _id: string
  book_id: string
  title: string
  author: string
  genre: string
  isbn: string
  quantity: number
  available?: number
}

interface User {
  _id: string
  user_id: string
  username: string
  email: string
  role: string
}
```

## Routing & Navigation

### 1. Conditional Rendering
```typescript
// Main page routing
export default function HomePage() {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return <LoadingSpinner />
  }

  if (!user) {
    return <LoginForm />
  }

  if (user.role === "admin") {
    return <AdminDashboard />
  }

  return <UserDashboard />
}
```

### 2. Tab Navigation
```typescript
const [currentView, setCurrentView] = useState<"search" | "mybooks">("search")

// Tab buttons
<Button 
  variant={currentView === "search" ? "default" : "outline"} 
  onClick={() => setCurrentView("search")}
>
  Tìm sách
</Button>

// Conditional content
{currentView === "search" && <SearchContent />}
{currentView === "mybooks" && <MyBooksContent />}
```

## Performance Optimization

### 1. Lazy Loading
```typescript
// Chỉ load data khi cần
useEffect(() => {
  if (currentView === "mybooks") {
    loadBorrowedBooks()
  }
}, [currentView])
```

### 2. Debounced Search
```typescript
// Debounce search input (có thể implement)
const [searchQuery, setSearchQuery] = useState("")
const [debouncedQuery, setDebouncedQuery] = useState("")

useEffect(() => {
  const timer = setTimeout(() => {
    setDebouncedQuery(searchQuery)
  }, 500)
  
  return () => clearTimeout(timer)
}, [searchQuery])
```

### 3. Memoization (nếu cần)
```typescript
const expensiveValue = useMemo(() => {
  return computeExpensiveValue(data)
}, [data])

const handleClick = useCallback(() => {
  doSomething()
}, [dependencies])
```

## Testing

### 1. Component Testing Setup
```bash
npm install --save-dev @testing-library/react @testing-library/jest-dom jest jest-environment-jsdom
```

### 2. Test Examples
```typescript
import { render, screen, fireEvent } from '@testing-library/react'
import { AuthProvider } from '@/components/auth-provider'
import { LoginForm } from '@/components/login-form'

test('renders login form', () => {
  render(
    <AuthProvider>
      <LoginForm />
    </AuthProvider>
  )
  
  expect(screen.getByText('Đăng nhập')).toBeInTheDocument()
})

test('handles login submission', async () => {
  render(
    <AuthProvider>
      <LoginForm />
    </AuthProvider>
  )
  
  fireEvent.change(screen.getByLabelText('Tên đăng nhập'), {
    target: { value: 'testuser' }
  })
  
  fireEvent.click(screen.getByText('Đăng nhập'))
  
  // Assert login behavior
})
```

## Deployment

### 1. Build Production
```bash
npm run build
npm start
```

### 2. Environment Variables
```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_APP_NAME=Library Management System
```

### 3. Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Best Practices

### 1. Code Organization
```
components/
├── ui/           # Reusable UI components
├── forms/        # Form components  
├── layouts/      # Layout components
└── features/     # Feature-specific components
```

### 2. Type Safety
```typescript
// Strict typing cho props
interface ComponentProps {
  user: User
  onAction: (id: string) => void
  isLoading?: boolean
}

// Type guards
const isUser = (user: any): user is User => {
  return user && typeof user.username === 'string'
}
```

### 3. Error Boundaries
```typescript
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return <h1>Something went wrong.</h1>
    }

    return this.props.children
  }
}
```

## Troubleshooting

### Common Issues

#### 1. "useAuth must be used within an AuthProvider"
```typescript
// Wrap component với AuthProvider
<AuthProvider>
  <YourComponent />
</AuthProvider>
```

#### 2. CORS Errors
```typescript
// Đảm bảo backend CORS config đúng
// Backend: app.run(host="0.0.0.0", port=8000)
// Frontend: http://localhost:3000
```

#### 3. Token Expired
```typescript
// Check token expiry trong AuthProvider
const payload = JSON.parse(atob(token.split('.')[1]))
const now = Date.now() / 1000

if (payload.exp < now) {
  localStorage.removeItem('token')
  setToken(null)
  setUser(null)
}
```

#### 4. Build Errors
```bash
# Clear cache
rm -rf .next
rm -rf node_modules
npm install
npm run build
```

## Future Enhancements

### 1. State Management
- Redux Toolkit cho complex state
- React Query cho server state
- Zustand cho lightweight state

### 2. UI/UX Improvements
- Dark/Light theme toggle
- Loading skeletons
- Infinite scrolling
- Drag & drop
- Keyboard shortcuts

### 3. Performance
- Code splitting
- Image optimization
- Service worker caching
- Bundle analysis

### 4. Accessibility
- ARIA labels
- Keyboard navigation
- Screen reader support
- Color contrast compliance
