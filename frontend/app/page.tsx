"use client"

import { useState, useEffect } from "react"
import { AuthForm } from "@/components/auth-form"
import { UserDashboard } from "@/components/user-dashboard"
import { AdminDashboard } from "@/components/admin-dashboard"
import { AuthService, type User } from "@/lib/auth"

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const currentUser = AuthService.getCurrentUser()
    setUser(currentUser)
    setIsLoading(false)
  }, [])

  const handleAuthSuccess = () => {
    const currentUser = AuthService.getCurrentUser()
    setUser(currentUser)
  }

  const handleLogout = () => {
    AuthService.logout()
    setUser(null)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <AuthForm onAuthSuccess={handleAuthSuccess} />
  }

  return user.role === "admin" ? (
    <AdminDashboard user={user} onLogout={handleLogout} />
  ) : (
    <UserDashboard user={user} onLogout={handleLogout} />
  )
}
