"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowDownRight, ArrowUpRight, CalendarDays, KeyRound, Layers, LogOut, Sparkles, TrendingUp } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer, Tooltip } from "recharts"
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
import { StatTile } from "@/components/stat-tile"
import { categoryColor } from "@/lib/categories"
import { categoryIcon } from "@/lib/category-icons"
import { ExpenseList } from "@/components/expense-list"
import { AddExpenseForm } from "@/components/add-expense-form"
import { BudgetManager } from "@/components/budget-manager"
import { ExpenseAnalytics } from "@/components/expense-analytics"
import { ExportManager } from "@/components/export-manager"
import { ThemeToggle } from "@/components/theme-toggle"
import { ChangePasswordDialog } from "@/components/change-password-dialog"
import { BrandMark } from "@/components/brand"
import { useToast } from "@/hooks/use-toast"
import { formatCurrency, formatDate, monthKey, startOfMonthYmd, todayYmd } from "@/lib/format"
import { sortExpenses, type Expense } from "@/lib/types"

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "expenses", label: "Expenses" },
  { value: "analytics", label: "Analytics" },
  { value: "budgets", label: "Budgets" },
  { value: "export", label: "Export" },
]

function greeting() {
  const hour = new Date().getHours()
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
}

function SparkTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload
  return (
    <div className="rounded-lg border border-white/15 bg-[#1e1b4b]/90 px-2.5 py-1.5 text-xs text-white shadow-lg backdrop-blur">
      <p className="text-white/70">{point.label}</p>
      <p className="font-semibold tabular-nums">{formatCurrency(point.amount)}</p>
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

    const now = new Date()
    const dayOfMonth = now.getDate()
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const perDay = new Map<number, number>()
    current.forEach((e) => {
      const d = Number(e.date.slice(8, 10))
      perDay.set(d, (perDay.get(d) ?? 0) + e.amount)
    })
    const daily = Array.from({ length: dayOfMonth }, (_, i) => ({
      day: i + 1,
      label: formatDate(`${thisMonth}-${String(i + 1).padStart(2, "0")}`),
      amount: perDay.get(i + 1) ?? 0,
    }))

    return {
      total,
      currentTotal,
      currentCount: current.length,
      change,
      average: expenses.length ? total / expenses.length : 0,
      top,
      daily,
      dayOfMonth,
      daysInMonth,
      monthName: now.toLocaleDateString("en-IN", { month: "long" }),
      perDayAverage: dayOfMonth ? currentTotal / dayOfMonth : 0,
    }
  }, [expenses])

  const [heroWhole, heroFraction] = formatCurrency(stats.currentTotal).split(".")
  const TopIcon = stats.top ? categoryIcon(stats.top[0]) : Sparkles

  const initial = (user?.username?.[0] ?? "?").toUpperCase()

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="text-base font-semibold tracking-tight">Expense Tracker</span>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 rounded-full px-2 pr-3">
                  <span
                    className="flex size-8 items-center justify-center rounded-full text-xs font-semibold text-white"
                    style={{ backgroundImage: "var(--grad-brand)" }}
                  >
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
        <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting()}, {user?.username}
        </h1>

        {/* Hero: this month's spending */}
        <section className="aurora relative mb-5 overflow-hidden rounded-[1.75rem] p-6 text-white shadow-[0_34px_70px_-34px_rgb(79_70_229/0.8)] sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-white/75">
                <span>Spent in {stats.monthName}</span>
                {!loading && stats.change !== null && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-xs font-medium backdrop-blur">
                    {stats.change > 0 ? (
                      <ArrowUpRight className="size-3.5 text-rose-200" />
                    ) : (
                      <ArrowDownRight className="size-3.5 text-emerald-200" />
                    )}
                    {Math.abs(stats.change).toFixed(0)}% vs last month
                  </span>
                )}
              </div>

              {loading ? (
                <Skeleton className="mt-4 h-14 w-64 bg-white/15" />
              ) : (
                <p className="mt-3 text-[clamp(2.6rem,7vw,4.25rem)] font-semibold leading-none tracking-tight tabular-nums">
                  {heroWhole}
                  <span className="text-[0.5em] font-medium text-white/55">.{heroFraction}</span>
                </p>
              )}

              <div className="mt-7 max-w-md">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="Days of the month elapsed" aria-valuenow={stats.dayOfMonth} aria-valuemin={0} aria-valuemax={stats.daysInMonth}>
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 via-pink-300 to-fuchsia-300"
                    style={{ width: `${(stats.dayOfMonth / stats.daysInMonth) * 100}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-xs text-white/70">
                  <span>
                    Day {stats.dayOfMonth} of {stats.daysInMonth}
                  </span>
                  <span className="tabular-nums">{formatCurrency(stats.perDayAverage)} a day</span>
                </div>
              </div>
            </div>

            <div className="h-36 sm:h-44" aria-hidden>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.daily} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip content={<SparkTooltip />} cursor={{ stroke: "#fff", strokeOpacity: 0.35 }} />
                  <Area type="monotone" dataKey="amount" stroke="#ffffff" strokeWidth={2} fill="url(#heroFill)" dot={false} activeDot={{ r: 4, fill: "#fff", stroke: "none" }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="All-time spend" value={formatCurrency(stats.total)} hint={`${expenses.length} expense${expenses.length === 1 ? "" : "s"}`} icon={Layers} hue="#6366f1" loading={loading} />
          <StatTile label="Average expense" value={formatCurrency(stats.average)} hint="Per transaction" icon={TrendingUp} hue="#14b8a6" loading={loading} />
          <StatTile
            label="Top category this month"
            value={stats.top ? stats.top[0] : "—"}
            hint={stats.top ? formatCurrency(stats.top[1]) : "No spending yet"}
            icon={TopIcon}
            hue={stats.top ? categoryColor(stats.top[0]) : "#94a3b8"}
            loading={loading}
          />
          <StatTile label="Expenses this month" value={String(stats.currentCount)} hint={`${stats.monthName}, so far`} icon={CalendarDays} hue="#ec4899" loading={loading} />
        </div>

        <Tabs value={tab} onValueChange={setTab} className="gap-6">
          <TabsList className="h-11 w-full justify-start gap-1 self-start overflow-x-auto rounded-full border bg-card/70 p-1 shadow-sm backdrop-blur sm:w-fit">
            {TABS.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="h-9 flex-none rounded-full border-0 bg-transparent px-4 text-muted-foreground shadow-none transition-colors hover:text-foreground data-[state=active]:bg-[image:var(--grad-primary)] data-[state=active]:text-white data-[state=active]:shadow-[0_6px_16px_-6px_rgb(91_75_245/0.7)] dark:data-[state=active]:bg-[image:var(--grad-primary)] dark:data-[state=active]:text-white"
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
