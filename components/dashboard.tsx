"use client"

import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ExpenseList } from "@/components/expense-list"
import { AddExpenseForm } from "@/components/add-expense-form"
import { BudgetManager } from "@/components/budget-manager"
import { ExpenseAnalytics } from "@/components/expense-analytics"
import { ExportManager } from "@/components/export-manager"
import { ThemeToggle } from "@/components/theme-toggle"
import { LogOut, DollarSign, TrendingUp, Calendar, Wallet } from "lucide-react"
import { useState, useEffect } from "react"

interface Expense {
  id: string
  description: string
  amount: number
  category: string
  date: string
  tags?: string[]
  notes?: string
  createdAt: string
}

export function Dashboard() {
  const { user, logout } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [budgetKey, setBudgetKey] = useState(0) // Force re-render when budgets change

  useEffect(() => {
    fetchExpenses()
  }, [])

  const fetchExpenses = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/expenses", {
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()
        setExpenses(data)
      }
    } catch (error) {
      console.error("Failed to fetch expenses:", error)
    } finally {
      setLoading(false)
    }
  }

  const addExpense = (newExpense: Expense) => {
    setExpenses([newExpense, ...expenses])
  }

  const deleteExpense = (expenseId: string) => {
    setExpenses(expenses.filter((expense) => expense.id !== expenseId))
  }

  const handleBudgetChange = () => {
    setBudgetKey((prev) => prev + 1) // Force re-render of budget-related components
  }

  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const thisMonthExpenses = expenses.filter((expense) => {
    const expenseDate = new Date(expense.date)
    const now = new Date()
    return expenseDate.getMonth() === now.getMonth() && expenseDate.getFullYear() === now.getFullYear()
  })
  const monthlyTotal = thisMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0)

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-muted/40 dark:from-background dark:via-muted/10 dark:to-muted/20">
      {/* Header */}
      <header className="border-b border-slate-200/60 bg-white/80 backdrop-blur-md shadow-sm dark:bg-background/90">
        <div className="container mx-auto px-4 py-6 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-emerald-600 rounded-xl flex items-center justify-center">
              <Wallet className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
                Expense Tracker
              </h1>
              <p className="text-muted-foreground">
                Welcome back, <span className="font-semibold text-blue-600 dark:text-blue-400">{user?.username}</span>!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              variant="outline"
              onClick={logout}
              className="border-slate-200 hover:bg-red-50 hover:border-red-200 hover:text-red-600 dark:hover:bg-red-950 dark:hover:border-red-800 dark:hover:text-red-400 transition-colors bg-transparent"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-blue-100">Total Expenses</CardTitle>
              <DollarSign className="h-5 w-5 text-blue-200" />
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold">${totalExpenses.toFixed(2)}</div>
              <p className="text-xs text-blue-200">All time expenses</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-gradient-to-br from-emerald-600 to-emerald-700 dark:from-emerald-700 dark:to-emerald-800 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-emerald-100">This Month</CardTitle>
              <Calendar className="h-5 w-5 text-emerald-200" />
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold">${monthlyTotal.toFixed(2)}</div>
              <p className="text-xs text-emerald-200">{thisMonthExpenses.length} expenses this month</p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-gradient-to-br from-amber-500 to-orange-600 dark:from-amber-600 dark:to-orange-700 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -mr-10 -mt-10"></div>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-amber-100">Average</CardTitle>
              <TrendingUp className="h-5 w-5 text-amber-200" />
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold">
                ${expenses.length > 0 ? (totalExpenses / expenses.length).toFixed(2) : "0.00"}
              </div>
              <p className="text-xs text-amber-200">Per expense</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-background/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700">
            <TabsTrigger
              value="overview"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-emerald-600 data-[state=active]:text-white"
            >
              Overview
            </TabsTrigger>
            <TabsTrigger
              value="analytics"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-emerald-600 data-[state=active]:text-white"
            >
              Analytics
            </TabsTrigger>
            <TabsTrigger
              value="budgets"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-emerald-600 data-[state=active]:text-white"
            >
              Budgets
            </TabsTrigger>
            <TabsTrigger
              value="expenses"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-emerald-600 data-[state=active]:text-white"
            >
              Expenses
            </TabsTrigger>
            <TabsTrigger
              value="export"
              className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-emerald-600 data-[state=active]:text-white"
            >
              Export
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <AddExpenseForm onExpenseAdded={addExpense} />
              <ExpenseList
                expenses={expenses.slice(0, 5)}
                loading={loading}
                onExpenseDeleted={deleteExpense}
                showTitle={false}
              />
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <ExpenseAnalytics expenses={expenses} key={budgetKey} />
          </TabsContent>

          <TabsContent value="budgets" className="space-y-6">
            <BudgetManager expenses={expenses} onBudgetChange={handleBudgetChange} />
          </TabsContent>

          <TabsContent value="expenses" className="space-y-6">
            <ExpenseList expenses={expenses} loading={loading} onExpenseDeleted={deleteExpense} />
          </TabsContent>

          <TabsContent value="export" className="space-y-6">
            <ExportManager expenses={expenses} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
