"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowDownRight, ArrowUpRight, KeyRound, LogOut } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { ExpenseList } from "@/components/expense-list"
import { AddExpenseForm } from "@/components/add-expense-form"
import { BudgetManager } from "@/components/budget-manager"
import { ExpenseAnalytics } from "@/components/expense-analytics"
import { ExportManager } from "@/components/export-manager"
import { ThemeToggle } from "@/components/theme-toggle"
import { ChangePasswordDialog } from "@/components/change-password-dialog"
import { BrandMark } from "@/components/brand"
import { useToast } from "@/hooks/use-toast"
import { formatCurrency, monthKey, startOfMonthYmd, todayYmd } from "@/lib/format"
import { sortExpenses, type Expense } from "@/lib/types"
import { cn } from "@/lib/utils"

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "expenses", label: "Expenses" },
  { value: "analytics", label: "Analytics" },
  { value: "budgets", label: "Budgets" },
  { value: "export", label: "Export" },
]

function StatCard({
  label,
  value,
  hint,
  loading,
}: {
  label: string
  value: string
  hint: React.ReactNode
  loading: boolean
}) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-xs">
      <p className="text-sm text-muted-foreground">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-32" />
      ) : (
        <p className="mt-1.5 truncate text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      )}
      <div className="mt-1.5 min-h-5 text-xs text-muted-foreground">{loading ? <Skeleton className="h-3 w-24" /> : hint}</div>
    </div>
  )
}

export function Dashboard() {
  const { user, logout } = useAuth()
  const { toast } = useToast()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState("overview")
  const [passwordOpen, setPasswordOpen] = useState(false)
  const [budgetKey, setBudgetKey] = useState(0)

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch("/api/expenses", { credentials: "include" })
        if (!response.ok) throw new Error("Request failed")
        setExpenses(sortExpenses(await response.json()))
      } catch (error) {
        console.error("Failed to fetch expenses:", error)
        toast({ title: "Couldn't load expenses", description: "Please refresh the page.", variant: "destructive" })
      } finally {
        setLoading(false)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const addExpense = (expense: Expense) => setExpenses((prev) => sortExpenses([expense, ...prev]))
  const deleteExpense = (id: string) => setExpenses((prev) => prev.filter((e) => e.id !== id))

  const stats = useMemo(() => {
    const thisMonth = monthKey(todayYmd())
    const lastMonth = monthKey(startOfMonthYmd(1))
    const total = expenses.reduce((sum, e) => sum + e.amount, 0)
    const current = expenses.filter((e) => monthKey(e.date) === thisMonth)
    const previous = expenses.filter((e) => monthKey(e.date) === lastMonth)
    const currentTotal = current.reduce((sum, e) => sum + e.amount, 0)
    const previousTotal = previous.reduce((sum, e) => sum + e.amount, 0)
    const change = previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : null

    const byCategory = new Map<string, number>()
    current.forEach((e) => byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount))
    const top = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0]

    return {
      total,
      currentTotal,
      currentCount: current.length,
      change,
      average: expenses.length ? total / expenses.length : 0,
      top,
    }
  }, [expenses])

  const initial = (user?.username?.[0] ?? "?").toUpperCase()

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="text-base font-semibold tracking-tight">Expense Tracker</span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 px-2">
                  <span className="flex size-7 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    {initial}
                  </span>
                  <span className="hidden max-w-[10rem] truncate text-sm font-medium sm:inline">{user?.username}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="font-normal">
                  <span className="block text-xs text-muted-foreground">Signed in as</span>
                  <span className="block truncate text-sm font-medium">{user?.username}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setPasswordOpen(true)}>
                  <KeyRound className="mr-2 size-4" /> Change password
                </DropdownMenuItem>
                <DropdownMenuItem onClick={logout}>
                  <LogOut className="mr-2 size-4" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Hello, {user?.username}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Here&apos;s how your spending looks.</p>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <StatCard label="This month" value={formatCurrency(stats.currentTotal)} loading={loading} hint={
            stats.change === null ? (
              `${stats.currentCount} expense${stats.currentCount === 1 ? "" : "s"}`
            ) : (
              <span className="inline-flex items-center gap-1">
                <span
                  className={cn(
                    "inline-flex items-center font-medium",
                    stats.change > 0 ? "text-destructive" : "text-success",
                  )}
                >
                  {stats.change > 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                  {Math.abs(stats.change).toFixed(0)}%
                </span>
                vs last month
              </span>
            )
          } />
          <StatCard label="All-time spend" value={formatCurrency(stats.total)} loading={loading} hint={`${expenses.length} expense${expenses.length === 1 ? "" : "s"}`} />
          <StatCard label="Average expense" value={formatCurrency(stats.average)} loading={loading} hint="Per transaction" />
          <StatCard
            label="Top category"
            value={stats.top ? stats.top[0] : "—"}
            loading={loading}
            hint={stats.top ? `${formatCurrency(stats.top[1])} this month` : "No spending this month"}
          />
        </div>

        <Tabs value={tab} onValueChange={setTab} className="gap-6">
          <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b bg-transparent p-0">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="relative -mb-px h-10 flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-3 text-muted-foreground shadow-none hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-primary dark:data-[state=active]:text-foreground"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <AddExpenseForm onExpenseAdded={addExpense} />
              </div>
              <div className="lg:col-span-3">
                <ExpenseList
                  expenses={expenses}
                  loading={loading}
                  onExpenseDeleted={deleteExpense}
                  title="Recent expenses"
                  limit={6}
                  onViewAll={() => setTab("expenses")}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="expenses">
            <ExpenseList expenses={expenses} loading={loading} onExpenseDeleted={deleteExpense} title="All expenses" filterable />
          </TabsContent>

          <TabsContent value="analytics">
            <ExpenseAnalytics expenses={expenses} key={budgetKey} />
          </TabsContent>

          <TabsContent value="budgets">
            <BudgetManager expenses={expenses} onBudgetChange={() => setBudgetKey((k) => k + 1)} />
          </TabsContent>

          <TabsContent value="export">
            <ExportManager expenses={expenses} />
          </TabsContent>
        </Tabs>
      </main>

      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} />
    </div>
  )
}
