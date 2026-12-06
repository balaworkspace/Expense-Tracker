// API utility functions for making requests to the Express backend

// Requests go to "/api" on the same origin as the frontend; next.config.mjs proxies
// them to the Express server. Being same-origin avoids CORS and cross-site cookie
// problems (e.g. opening the app on 127.0.0.1 or a port other than 3000).
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api"

interface ApiResponse<T = any> {
  success?: boolean
  data?: T
  error?: string
}

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`

    const config: RequestInit = {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    }

    try {
      const response = await fetch(url, config)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error)
      throw error
    }
  }

  // Generic HTTP methods
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "GET" })
  }

  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: "PUT",
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "DELETE" })
  }

  // Authentication methods
  async login(username: string, password: string) {
    return this.request("/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    })
  }

  async register(username: string, password: string) {
    return this.request("/register", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    })
  }

  async logout() {
    return this.request("/logout", {
      method: "POST",
    })
  }

  async getCurrentUser() {
    return this.request("/me")
  }

  // Expense methods
  async getExpenses() {
    return this.request("/expenses")
  }

  async createExpense(expense: {
    description: string
    amount: number
    category: string
    date: string
    tags?: string[]
    notes?: string
  }) {
    return this.request("/expenses", {
      method: "POST",
      body: JSON.stringify(expense),
    })
  }

  async updateExpense(
    expenseId: string,
    expense: {
      description?: string
      amount?: number
      category?: string
      date?: string
      tags?: string[]
      notes?: string
    },
  ) {
    return this.request(`/expenses/${expenseId}`, {
      method: "PUT",
      body: JSON.stringify(expense),
    })
  }

  async deleteExpense(expenseId: string) {
    return this.request(`/expenses/${expenseId}`, {
      method: "DELETE",
    })
  }

  // Budget methods
  async getBudgets() {
    return this.request("/budgets")
  }

  async createBudget(budget: {
    category: string
    amount: number
    period: string
  }) {
    return this.request("/budgets", {
      method: "POST",
      body: JSON.stringify(budget),
    })
  }

  async deleteBudget(budgetId: string) {
    return this.request(`/budgets/${budgetId}`, {
      method: "DELETE",
    })
  }
}

export const apiClient = new ApiClient(API_BASE_URL)

export const api = apiClient

export default apiClient
