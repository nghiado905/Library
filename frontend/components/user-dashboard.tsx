"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LibraryAPI, type Book } from "@/lib/api"
import type { User } from "@/lib/auth"
import { Search, BookOpen, LogOut, RefreshCw, BookIcon, RotateCcw } from "lucide-react"

interface UserDashboardProps {
  user: User
  onLogout: () => void
}

export function UserDashboard({ user, onLogout }: UserDashboardProps) {
  const [books, setBooks] = useState<Book[]>([])
  const [borrowedBooks, setBorrowedBooks] = useState<Book[]>([])
  const [filteredBooks, setFilteredBooks] = useState<Book[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [borrowedLoading, setBorrowedLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [activeTab, setActiveTab] = useState("search")
  const [selectedBorrowedIds, setSelectedBorrowedIds] = useState<Set<string>>(new Set())
  const [bulkReturning, setBulkReturning] = useState(false)

  useEffect(() => {
    loadBooks()
    loadBorrowedBooks()
  }, [])

  useEffect(() => {
    if (searchQuery.trim() === "") {
      setFilteredBooks(books)
    } else {
      const filtered = books.filter(
        (book) =>
          book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.genre.toLowerCase().includes(searchQuery.toLowerCase()),
      )
      setFilteredBooks(filtered)
    }
  }, [searchQuery, books])

  const loadBooks = async () => {
    try {
      setIsLoading(true)
      if (searchQuery.trim() === "") {
        setBooks([])
        setFilteredBooks([])
        return
      }
      const booksData = await LibraryAPI.searchBooks(searchQuery)
      setBooks(booksData)
      setFilteredBooks(booksData)
    } catch (error) {
      console.log("[v0] Error loading books:", error)
      showMessage("error", "Failed to load books")
    } finally {
      setIsLoading(false)
    }
  }

  const loadBorrowedBooks = async () => {
    try {
      setBorrowedLoading(true)
      const borrowedData = await LibraryAPI.getUserBorrowedBooks()
      setBorrowedBooks(borrowedData)
      // Clean up selections that no longer exist
      setSelectedBorrowedIds((prev) => {
        const next = new Set<string>()
        borrowedData.forEach((b) => {
          if (prev.has(b.book_id)) next.add(b.book_id)
        })
        return next
      })
    } catch (error) {
      console.log("[v0] Error loading borrowed books:", error)
      showMessage("error", "Failed to load borrowed books")
    } finally {
      setBorrowedLoading(false)
    }
  }

  const showMessage = (type: "success" | "error", text: string) => {
    setMessage({ type, text })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleBorrowBook = async (bookId: string, title: string) => {
    try {
      setActionLoading(bookId)
      await LibraryAPI.borrowBook(bookId)
      showMessage("success", `Successfully borrowed "${title}"`)
      await loadBooks()
      await loadBorrowedBooks()
    } catch (error) {
      console.log("[v0] Error borrowing book:", error)
      showMessage("error", error instanceof Error ? error.message : "Failed to borrow book")
    } finally {
      setActionLoading(null)
    }
  }

  const handleReturnBook = async (bookId: string, title: string) => {
    try {
      setActionLoading(bookId)
      await LibraryAPI.returnBook(bookId)
      showMessage("success", `Successfully returned "${title}"`)
      await loadBooks()
      await loadBorrowedBooks()
    } catch (error) {
      console.log("[v0] Error returning book:", error)
      showMessage("error", error instanceof Error ? error.message : "Failed to return book")
    } finally {
      setActionLoading(null)
    }
  }

  const toggleSelectBorrowed = (bookId: string) => {
    setSelectedBorrowedIds((prev) => {
      const next = new Set(prev)
      if (next.has(bookId)) next.delete(bookId)
      else next.add(bookId)
      return next
    })
  }

  const toggleSelectAllBorrowed = () => {
    if (selectedBorrowedIds.size === borrowedBooks.length) {
      setSelectedBorrowedIds(new Set())
    } else {
      setSelectedBorrowedIds(new Set(borrowedBooks.map((b) => b.book_id)))
    }
  }

  const handleReturnSelected = async () => {
    if (selectedBorrowedIds.size === 0) return
    try {
      setBulkReturning(true)
      const ids = Array.from(selectedBorrowedIds)
      await Promise.all(ids.map((id) => LibraryAPI.returnBook(id)))
      showMessage("success", "Selected books were returned")
      setSelectedBorrowedIds(new Set())
      await loadBooks()
      await loadBorrowedBooks()
    } catch (error) {
      console.log("[v0] Error returning selected books:", error)
      showMessage("error", error instanceof Error ? error.message : "Failed to return selected books")
    } finally {
      setBulkReturning(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <BookOpen className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Library System</h1>
                <p className="text-sm text-muted-foreground">Welcome, {user.username}</p>
              </div>
            </div>
            <Button variant="outline" onClick={onLogout} className="flex items-center space-x-2 bg-transparent">
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Message Display */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-md ${
              message.type === "success"
                ? "bg-green-500/10 text-green-500 border border-green-500/20"
                : "bg-destructive/10 text-destructive border border-destructive/20"
            }`}
          >
            {message.text}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="search" className="flex items-center space-x-2">
              <Search className="h-4 w-4" />
              <span>Find Books</span>
            </TabsTrigger>
            <TabsTrigger value="borrowed" className="flex items-center space-x-2">
              <BookIcon className="h-4 w-4" />
              <span>My Books</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="space-y-6">
            {/* Search Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Search className="h-5 w-5" />
                  <span>Search Books</span>
                </CardTitle>
                <CardDescription>Search for books by title, author, or genre</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex space-x-4">
                  <Input
                    placeholder="Search books..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1"
                  />
                  <Button variant="outline" onClick={loadBooks} disabled={isLoading}>
                    <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Available Books Grid */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Available Books</h2>
                <Badge variant="secondary">{filteredBooks.length} books found</Badge>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[...Array(6)].map((_, i) => (
                    <Card key={i} className="animate-pulse">
                      <CardHeader>
                        <div className="h-4 bg-muted rounded w-3/4"></div>
                        <div className="h-3 bg-muted rounded w-1/2"></div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="h-3 bg-muted rounded"></div>
                          <div className="h-3 bg-muted rounded w-2/3"></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : filteredBooks.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium mb-2">No books found</h3>
                    <p className="text-muted-foreground">
                      {searchQuery ? "Try adjusting your search terms" : "Start by searching for books"}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredBooks.map((book) => (
                    <Card key={book.book_id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <CardTitle className="text-lg line-clamp-2">{book.title}</CardTitle>
                        <CardDescription>by {book.author}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Genre:</span>
                            <Badge variant="outline">{book.genre}</Badge>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">ISBN:</span>
                            <span className="font-mono text-xs">{book.isbn}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Available:</span>
                            <Badge variant={book.available > 0 ? "default" : "destructive"}>
                              {book.available} / {book.quantity}
                            </Badge>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleBorrowBook(book.book_id, book.title)}
                            disabled={book.available === 0 || actionLoading === book.book_id}
                            className="w-full"
                          >
                            {actionLoading === book.book_id ? (
                              <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : (
                              "Borrow Book"
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="borrowed" className="space-y-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">My Borrowed Books</h2>
                <div className="flex items-center space-x-2">
                  <Badge variant="secondary">{borrowedBooks.length} books borrowed</Badge>
                  <Button variant="outline" size="sm" onClick={loadBorrowedBooks} disabled={borrowedLoading}>
                    <RefreshCw className={`h-4 w-4 ${borrowedLoading ? "animate-spin" : ""}`} />
                  </Button>
                </div>
              </div>

              {/* Bulk actions */}
              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <button
                    type="button"
                    className="underline text-muted-foreground"
                    onClick={toggleSelectAllBorrowed}
                    disabled={borrowedLoading || borrowedBooks.length === 0}
                  >
                    {selectedBorrowedIds.size === borrowedBooks.length && borrowedBooks.length > 0
                      ? "Clear selection"
                      : "Select all"}
                  </button>
                  {selectedBorrowedIds.size > 0 && (
                    <span className="ml-2 text-muted-foreground">({selectedBorrowedIds.size} selected)</span>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleReturnSelected}
                  disabled={selectedBorrowedIds.size === 0 || bulkReturning}
                >
                  {bulkReturning ? <RefreshCw className="h-4 w-4 animate-spin" /> : "Return Selected"}
                </Button>
              </div>

              {borrowedLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[...Array(3)].map((_, i) => (
                    <Card key={i} className="animate-pulse">
                      <CardHeader>
                        <div className="h-4 bg-muted rounded w-3/4"></div>
                        <div className="h-3 bg-muted rounded w-1/2"></div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="h-3 bg-muted rounded"></div>
                          <div className="h-3 bg-muted rounded w-2/3"></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : borrowedBooks.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-12">
                    <BookIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-medium mb-2">No borrowed books</h3>
                    <p className="text-muted-foreground">
                      You haven't borrowed any books yet. Go to the "Find Books" tab to start borrowing!
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {borrowedBooks.map((book) => (
                    <Card
                      key={book.book_id}
                      className={`hover:shadow-lg transition-shadow border ${
                        selectedBorrowedIds.has(book.book_id) ? "border-primary" : "border-primary/20"
                      }`}
                      onClick={() => toggleSelectBorrowed(book.book_id)}
                    >
                      <CardHeader>
                        <CardTitle className="text-lg line-clamp-2">{book.title}</CardTitle>
                        <CardDescription>by {book.author}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Genre:</span>
                            <Badge variant="outline">{book.genre}</Badge>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">ISBN:</span>
                            <span className="font-mono text-xs">{book.isbn}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Status:</span>
                            <Badge variant="default">Borrowed</Badge>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="checkbox"
                              checked={selectedBorrowedIds.has(book.book_id)}
                              onChange={() => toggleSelectBorrowed(book.book_id)}
                              onClick={(e) => e.stopPropagation()}
                            />
                            <span className="text-sm text-muted-foreground">Select</span>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleReturnBook(book.book_id, book.title)
                            }}
                            disabled={actionLoading === book.book_id}
                            className="w-full"
                          >
                            {actionLoading === book.book_id ? (
                              <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <>
                                <RotateCcw className="h-4 w-4 mr-2" />
                                Return Book
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
