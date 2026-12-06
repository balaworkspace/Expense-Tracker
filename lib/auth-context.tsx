"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import { API_BASE_URL } from "@/lib/api"

interface User {
  id: string
  username: string
}

export interface AuthResult {
  ok: boolean
  error?: string
}

interface AuthContextType {
  user: User | null
  login: (username: string, password: string) => Promise<AuthResult>
  register: (username: string, password: string) => Promise<AuthResult>
  logout: () => Promise<void>
  loading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const SERVER_UNREACHABLE =
  "Can't reach the server. Make sure the backend is running (cd server && npm start)."

async function authRequest(
  path: string,
  username: string,
  password: string,
): Promise<{ result: AuthResult; user?: User }> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username: username.trim(), password }),
    })

    const data = await response.json().catch(() => null)

    if (response.ok && data?.user) {
      return { result: { ok: true }, user: data.user }
    }

    // A proxy error (backend down) comes back as 5xx without our JSON error body
    if (!data?.error && response.status >= 500) {
      return { result: { ok: false, error: SERVER_UNREACHABLE } }
    }

    return { result: { ok: false, error: data?.error || `Request failed (${response.status})` } }
  } catch (error) {
    console.error(`Auth request to ${path} failed:`, error)
    return { result: { ok: false, error: SERVER_UNREACHABLE } }
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // Check if user is already logged in on mount
  useEffect(() => {
    checkAuthStatus()
  }, [])

  const checkAuthStatus = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/me`, {
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
      }
    } catch (error) {
      console.error("Auth check failed:", error)
    } finally {
      setLoading(false)
    }
  }

  const login = async (username: string, password: string): Promise<AuthResult> => {
    const { result, user } = await authRequest("/login", username, password)
    if (user) setUser(user)
    return result
  }

  const register = async (username: string, password: string): Promise<AuthResult> => {
    const { result, user } = await authRequest("/register", username, password)
    if (user) setUser(user)
    return result
  }

  const logout = async () => {
    try {
      await fetch(`${API_BASE_URL}/logout`, {
        method: "POST",
        credentials: "include",
      })
    } catch (error) {
      console.error("Logout failed:", error)
    } finally {
      setUser(null)
    }
  }

  return <AuthContext.Provider value={{ user, login, register, logout, loading }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
