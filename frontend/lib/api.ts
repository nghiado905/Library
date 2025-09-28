import { AuthService } from "./auth"

const API_BASE_URL = "http://localhost:8000"

export interface Book {
  book_id: string
  title: string
  author: string
  genre: string
  isbn: string
  quantity: number
  available: number
  created_at: string
  updated_at: string
}

export interface ActivityLog {
  _id: string
  user_id: string
  activity: string
  timestamp: string
  book_id?: string
}

export class LibraryAPI {
  private static async request(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...AuthService.getAuthHeaders(),
        ...options.headers,
      },
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "API request failed")
    }

    return response.json()
  }

  // User operations
  static async borrowBook(bookId: string): Promise<any> {
    return this.request(`/api/borrow/${bookId}`, { method: "POST" })
  }

  static async returnBook(bookId: string): Promise<any> {
    return this.request(`/api/return/${bookId}`, { method: "POST" })
  }

  static async searchBooks(query: string): Promise<Book[]> {
    if (!query || !query.trim()) {
      throw new Error("Search query is required")
    }
    return this.request(`/api/search?q=${encodeURIComponent(query)}`)
  }

  static async getUserBorrowedBooks(query: string = ""): Promise<Book[]> {
    if (query.trim()) {
      return this.request(`/api/user/search-borrowed-books?q=${encodeURIComponent(query)}`)
    }
    return this.request("/api/user/borrowed-books")
  }

  // Admin operations
  static async getAllBooks(): Promise<Book[]> {
    return this.request("/api/books")
  }

  static async addBook(book: Omit<Book, "book_id" | "available" | "created_at" | "updated_at">): Promise<any> {
    return this.request("/api/books", {
      method: "POST",
      body: JSON.stringify(book),
    })
  }

  static async updateBook(bookId: string, updates: Partial<Book>): Promise<any> {
    return this.request(`/api/books/${bookId}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    })
  }

  static async deleteBook(bookId: string): Promise<any> {
    return this.request(`/api/books/${bookId}`, { method: "DELETE" })
  }

  static async getBorrowingHistory(): Promise<ActivityLog[]> {
    return this.request("/api/logs")
  }

  static async getAllUsers(): Promise<any[]> {
    return this.request("/api/users")
  }

  static async initSampleData(): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/init-sample-data`)
    return response.json()
  }
}