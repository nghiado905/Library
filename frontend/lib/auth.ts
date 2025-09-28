export interface User {
  username: string
  role: "user" | "admin"
  user_id: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
}

const API_BASE_URL = "http://localhost:8000"

export class AuthService {
  private static getToken(): string | null {
    if (typeof window === "undefined") return null
    return localStorage.getItem("auth_token")
  }

  private static setToken(token: string): void {
    if (typeof window === "undefined") return
    localStorage.setItem("auth_token", token)
  }

  private static removeToken(): void {
    if (typeof window === "undefined") return
    localStorage.removeItem("auth_token")
  }

  static async login(username: string, password: string): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/api/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "Login failed")
    }

    const data: AuthResponse = await response.json()
    this.setToken(data.access_token)

    // Decode JWT to get user info
    const payload = JSON.parse(atob(data.access_token.split(".")[1]))
    return {
      username: payload.sub,
      role: payload.role,
      user_id: payload.user_id,
    }
  }

  static async register(
    username: string,
    password: string,
    email: string,
    role: "user" | "admin" = "user",
  ): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/api/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password, email, role }),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "Registration failed")
    }
  }

  static logout(): void {
    this.removeToken()
  }

  static getCurrentUser(): User | null {
    const token = this.getToken()
    if (!token) return null

    try {
      const payload = JSON.parse(atob(token.split(".")[1]))
      const now = Date.now() / 1000

      if (payload.exp < now) {
        this.removeToken()
        return null
      }

      return {
        username: payload.sub,
        role: payload.role,
        user_id: payload.user_id,
      }
    } catch {
      this.removeToken()
      return null
    }
  }

  static getAuthHeaders(): Record<string, string> {
    const token = this.getToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  }
}
