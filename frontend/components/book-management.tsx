"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { LibraryAPI, type Book } from "@/lib/api"
import { Plus, Edit, Trash2, RefreshCw } from "lucide-react"

interface BookManagementProps {
  books: Book[]
  onRefresh: () => void
}

export function BookManagement({ books, onRefresh }: BookManagementProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const showMessage = (type: "success" | "error", text: string) => {
    setMessage({ type, text })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleAddBook = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const bookData = {
      title: formData.get("title") as string,
      author: formData.get("author") as string,
      genre: formData.get("genre") as string,
      isbn: formData.get("isbn") as string,
      quantity: Number.parseInt(formData.get("quantity") as string),
    }

    try {
      await LibraryAPI.addBook(bookData)
      showMessage("success", "Book added successfully")
      setIsAddDialogOpen(false)
      onRefresh()
      ;(e.target as HTMLFormElement).reset()
    } catch (error) {
      showMessage("error", error instanceof Error ? error.message : "Failed to add book")
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditBook = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editingBook) return

    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const updates = {
      title: formData.get("title") as string,
      author: formData.get("author") as string,
      genre: formData.get("genre") as string,
      isbn: formData.get("isbn") as string,
      quantity: Number.parseInt(formData.get("quantity") as string),
    }

    try {
      await LibraryAPI.updateBook(editingBook.book_id, updates)
      showMessage("success", "Book updated successfully")
      setIsEditDialogOpen(false)
      setEditingBook(null)
      onRefresh()
    } catch (error) {
      showMessage("error", error instanceof Error ? error.message : "Failed to update book")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteBook = async (bookId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return

    setIsLoading(true)

    try {
      await LibraryAPI.deleteBook(bookId)
      showMessage("success", "Book deleted successfully")
      onRefresh()
    } catch (error) {
      showMessage("error", error instanceof Error ? error.message : "Failed to delete book")
    } finally {
      setIsLoading(false)
    }
  }

  const openEditDialog = (book: Book) => {
    setEditingBook(book)
    setIsEditDialogOpen(true)
  }

  return (
    <div className="space-y-6">
      {/* Message Display */}
      {message && (
        <div
          className={`p-4 rounded-md ${
            message.type === "success"
              ? "bg-green-500/10 text-green-500 border border-green-500/20"
              : "bg-destructive/10 text-destructive border border-destructive/20"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Header with Add Button */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Book Management</CardTitle>
              <CardDescription>Add, edit, or remove books from the library inventory</CardDescription>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center space-x-2">
                  <Plus className="h-4 w-4" />
                  <span>Add Book</span>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Book</DialogTitle>
                  <DialogDescription>Enter the details for the new book</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddBook} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="add-title">Title</Label>
                    <Input id="add-title" name="title" required placeholder="Enter book title" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="add-author">Author</Label>
                    <Input id="add-author" name="author" required placeholder="Enter author name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="add-genre">Genre</Label>
                    <Input id="add-genre" name="genre" required placeholder="Enter genre" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="add-isbn">ISBN</Label>
                    <Input id="add-isbn" name="isbn" required placeholder="Enter ISBN" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="add-quantity">Quantity</Label>
                    <Input
                      id="add-quantity"
                      name="quantity"
                      type="number"
                      min="1"
                      required
                      placeholder="Enter quantity"
                    />
                  </div>
                  <div className="flex space-x-2 pt-4">
                    <Button type="submit" disabled={isLoading} className="flex-1">
                      {isLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : "Add Book"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAddDialogOpen(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
      </Card>

      {/* Books List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {books.map((book) => (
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
                  <span className="text-muted-foreground">Stock:</span>
                  <Badge variant={book.available > 0 ? "default" : "destructive"}>
                    {book.available} / {book.quantity}
                  </Badge>
                </div>
                <div className="flex space-x-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditDialog(book)}
                    disabled={isLoading}
                    className="flex-1"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDeleteBook(book.book_id, book.title)}
                    disabled={isLoading}
                    className="flex-1"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Book</DialogTitle>
            <DialogDescription>Update the book details</DialogDescription>
          </DialogHeader>
          {editingBook && (
            <form onSubmit={handleEditBook} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title</Label>
                <Input id="edit-title" name="title" required defaultValue={editingBook.title} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-author">Author</Label>
                <Input id="edit-author" name="author" required defaultValue={editingBook.author} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-genre">Genre</Label>
                <Input id="edit-genre" name="genre" required defaultValue={editingBook.genre} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-isbn">ISBN</Label>
                <Input id="edit-isbn" name="isbn" required defaultValue={editingBook.isbn} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-quantity">Quantity</Label>
                <Input
                  id="edit-quantity"
                  name="quantity"
                  type="number"
                  min="1"
                  required
                  defaultValue={editingBook.quantity}
                />
              </div>
              <div className="flex space-x-2 pt-4">
                <Button type="submit" disabled={isLoading} className="flex-1">
                  {isLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : "Update Book"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditDialogOpen(false)
                    setEditingBook(null)
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
