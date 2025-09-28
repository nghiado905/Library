"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LibraryAPI, type Book, type ActivityLog } from "@/lib/api"
import type { User } from "@/lib/auth"
import { BookManagement } from "@/components/book-management"
import { ActivityTracking } from "@/components/activity-tracking"
import { Settings, BookOpen, LogOut, Users, Activity, Database } from "lucide-react"

interface AdminDashboardProps {
  user: User
  onLogout: () => void
}

export function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const [books, setBooks] = useState<Book[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    totalBooks: 0,
    availableBooks: 0,
    borrowedBooks: 0,
    totalUsers: 0,
  })

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      const [booksData, usersData, activitiesData] = await Promise.all([
        LibraryAPI.getAllBooks(),
        LibraryAPI.getAllUsers(),
        LibraryAPI.getBorrowingHistory(),
      ])

      setBooks(booksData)
      setUsers(usersData)
      setActivities(activitiesData)

      // Calculate stats
      const totalBooks = booksData.reduce((sum, book) => sum + book.quantity, 0)
      const availableBooks = booksData.reduce((sum, book) => sum + book.available, 0)
      const borrowedBooks = totalBooks - availableBooks

      setStats({
        totalBooks,
        availableBooks,
        borrowedBooks,
        totalUsers: usersData.length,
      })
    } catch (error) {
      console.error("Failed to load dashboard data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const refreshData = () => {
    loadDashboardData()
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Settings className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Admin Dashboard</h1>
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
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Books</CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : stats.totalBooks}</div>
              <p className="text-xs text-muted-foreground">Books in inventory</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Available</CardTitle>
              <BookOpen className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-500">{isLoading ? "..." : stats.availableBooks}</div>
              <p className="text-xs text-muted-foreground">Ready to borrow</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Borrowed</CardTitle>
              <BookOpen className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-500">{isLoading ? "..." : stats.borrowedBooks}</div>
              <p className="text-xs text-muted-foreground">Currently borrowed</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? "..." : stats.totalUsers}</div>
              <p className="text-xs text-muted-foreground">Registered users</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="books" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="books" className="flex items-center space-x-2">
              <Database className="h-4 w-4" />
              <span>Books</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center space-x-2">
              <Users className="h-4 w-4" />
              <span>Users</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex items-center space-x-2">
              <Activity className="h-4 w-4" />
              <span>Activity</span>
            </TabsTrigger>
            <TabsTrigger value="management" className="flex items-center space-x-2">
              <Settings className="h-4 w-4" />
              <span>Manage</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="books">
            <Card>
              <CardHeader>
                <CardTitle>Book Inventory</CardTitle>
                <CardDescription>Overview of all books in the library system</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-4">
                    {[...Array(5)].map((_, i) => (
                      <div
                        key={i}
                        className="flex items-center space-x-4 p-4 border border-border rounded-lg animate-pulse"
                      >
                        <div className="h-4 bg-muted rounded w-1/4"></div>
                        <div className="h-4 bg-muted rounded w-1/4"></div>
                        <div className="h-4 bg-muted rounded w-1/4"></div>
                        <div className="h-4 bg-muted rounded w-1/4"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-5 gap-4 p-4 bg-muted/50 rounded-lg font-medium text-sm">
                      <div>Title</div>
                      <div>Author</div>
                      <div>Genre</div>
                      <div>Available</div>
                      <div>Status</div>
                    </div>
                    {books.map((book) => (
                      <div key={book.book_id} className="grid grid-cols-5 gap-4 p-4 border border-border rounded-lg">
                        <div className="font-medium">{book.title}</div>
                        <div className="text-muted-foreground">{book.author}</div>
                        <div>
                          <Badge variant="outline">{book.genre}</Badge>
                        </div>
                        <div className="font-mono text-sm">
                          {book.available} / {book.quantity}
                        </div>
                        <div>
                          <Badge variant={book.available > 0 ? "default" : "destructive"}>
                            {book.available > 0 ? "Available" : "Out of Stock"}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Overview of all registered users</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-4">
                    {[...Array(5)].map((_, i) => (
                      <div
                        key={i}
                        className="flex items-center space-x-4 p-4 border border-border rounded-lg animate-pulse"
                      >
                        <div className="h-4 bg-muted rounded w-1/3"></div>
                        <div className="h-4 bg-muted rounded w-1/3"></div>
                        <div className="h-4 bg-muted rounded w-1/3"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg font-medium text-sm">
                      <div>Username</div>
                      <div>Email</div>
                      <div>Role</div>
                      <div>Joined</div>
                    </div>
                    {users.map((user) => (
                      <div key={user.user_id} className="grid grid-cols-4 gap-4 p-4 border border-border rounded-lg">
                        <div className="font-medium">{user.username}</div>
                        <div className="text-muted-foreground">{user.email}</div>
                        <div>
                          <Badge variant={user.role === "admin" ? "default" : "secondary"}>{user.role}</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(user.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity">
            <ActivityTracking activities={activities} isLoading={isLoading} />
          </TabsContent>

          <TabsContent value="management">
            <BookManagement books={books} onRefresh={refreshData} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
