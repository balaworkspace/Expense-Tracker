"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Trash2, Plus, AlertTriangle, CheckCircle } from "lucide-react"
import { api } from "@/lib/api"

interface Budget {
  id: string
  category: string
  amount: number
  period: string
  createdAt: string
  updatedAt: string
}

interface Expense {
  id: string
  description: string
  amount: number
  category: string
  date: string
  createdAt: string
}

interface BudgetManagerProps {
  expenses: Expense[]
  onBudgetChange: () => void
}

const EXPENSE_CATEGORIES = [
  "Food & Dining",
  "Transportation",
  "Shopping",
  "Entertainment",
  "Bills & Utilities",
  "Healthcare",
  "Travel",
  "Education",
  "Other",
]

export function BudgetManager({ expenses, onBudgetChange }: BudgetManagerProps) {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [newBudget, setNewBudget] = useState({
    category: "",
    amount: "",
    period: "monthly",
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchBudgets()
  }, [])

  const fetchBudgets = async () => {
    try {
      const data = await api.get<Budget[]>("/budgets")
      setBudgets(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error("Error fetching budgets:", error)
    }
  }

  const calculateSpent = (category: string, period: string) => {
    const now = new Date()
    const startDate =
      period === "monthly" ? new Date(now.getFullYear(), now.getMonth(), 1) : new Date(now.getFullYear(), 0, 1)

    return expenses
      .filter((expense) => expense.category === category && new Date(expense.date) >= startDate)
      .reduce((total, expense) => total + expense.amount, 0)
  }

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBudget.category || !newBudget.amount) return

    setLoading(true)
    try {
      await api.post("/budgets", newBudget)
      await fetchBudgets()
      setNewBudget({ category: "", amount: "", period: "monthly" })
      setShowAddForm(false)
      onBudgetChange()
    } catch (error) {
      console.error("Error adding budget:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteBudget = async (budgetId: string) => {
    try {
      await api.delete(`/budgets/${budgetId}`)
      await fetchBudgets()
      onBudgetChange()
    } catch (error) {
      console.error("Error deleting budget:", error)
    }
  }

  const getBudgetStatus = (spent: number, budgetAmount: number) => {
    const percentage = (spent / budgetAmount) * 100
    if (percentage >= 100) return { status: "exceeded", color: "bg-red-500", textColor: "text-red-600" }
    if (percentage >= 80) return { status: "warning", color: "bg-yellow-500", textColor: "text-yellow-600" }
    return { status: "good", color: "bg-emerald-500", textColor: "text-emerald-600" }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent">
            Budget Planning
          </h2>
          <p className="text-muted-foreground">Set and track your spending limits</p>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Budget
        </Button>
      </div>

      {showAddForm && (
        <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-emerald-50">
          <CardHeader>
            <CardTitle className="text-blue-700">Create New Budget</CardTitle>
            <CardDescription>Set spending limits for different categories</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddBudget} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={newBudget.category}
                    onValueChange={(value) => setNewBudget({ ...newBudget, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPENSE_CATEGORIES.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="amount">Budget Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newBudget.amount}
                    onChange={(e) => setNewBudget({ ...newBudget, amount: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="period">Period</Label>
                  <Select
                    value={newBudget.period}
                    onValueChange={(value) => setNewBudget({ ...newBudget, period: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700">
                  {loading ? "Adding..." : "Add Budget"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {budgets.map((budget) => {
          const spent = calculateSpent(budget.category, budget.period)
          const percentage = Math.min((spent / budget.amount) * 100, 100)
          const { status, color, textColor } = getBudgetStatus(spent, budget.amount)

          return (
            <Card key={budget.id} className="relative overflow-hidden border-2 hover:shadow-lg transition-shadow">
              <div className={`absolute top-0 left-0 right-0 h-1 ${color}`} />
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{budget.category}</CardTitle>
                  <div className="flex items-center gap-2">
                    {status === "exceeded" && <AlertTriangle className="w-4 h-4 text-red-500" />}
                    {status === "warning" && <AlertTriangle className="w-4 h-4 text-yellow-500" />}
                    {status === "good" && <CheckCircle className="w-4 h-4 text-emerald-500" />}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteBudget(budget.id)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <Badge variant="outline" className="w-fit">
                  {budget.period}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className={textColor}>Spent: ${spent.toFixed(2)}</span>
                    <span className="text-muted-foreground">Budget: ${budget.amount.toFixed(2)}</span>
                  </div>
                  <Progress value={percentage} className="h-2" />
                  <div className="text-center text-sm text-muted-foreground">{percentage.toFixed(1)}% used</div>
                </div>
                {status === "exceeded" && (
                  <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                    Over budget by ${(spent - budget.amount).toFixed(2)}
                  </div>
                )}
                {status === "warning" && (
                  <div className="text-sm text-yellow-600 bg-yellow-50 p-2 rounded">Approaching budget limit</div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {budgets.length === 0 && !showAddForm && (
        <Card className="text-center py-12 border-dashed border-2">
          <CardContent>
            <div className="text-muted-foreground mb-4">
              <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-blue-100 to-emerald-100 rounded-full flex items-center justify-center">
                <Plus className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No budgets set</h3>
              <p>Create your first budget to start tracking your spending limits</p>
            </div>
            <Button
              onClick={() => setShowAddForm(true)}
              className="bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700"
            >
              Create Budget
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
