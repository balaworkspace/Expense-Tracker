"use client"

import type React from "react"
import { useMemo, useState } from "react"
import { ChartPie, Layers, Repeat, Sparkles, TrendingUp } from "lucide-react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CategoryChip } from "@/components/category-chip"
import { StatTile } from "@/components/stat-tile"
import { categoryColor } from "@/lib/categories"
import { categoryIcon } from "@/lib/category-icons"
import { formatCompactCurrency, formatCurrency, formatDate, formatMonth, monthKey, startOfMonthYmd, toYmd } from "@/lib/format"
import type { Expense } from "@/lib/types"

interface ExpenseAnalyticsProps {
  expenses: Expense[]
}

// Same indigo to violet to pink run as --grad-brand, for SVG gradients.
const INDIGO = "#6366f1"
const VIOLET = "#a855f7"
const PINK = "#ec4899"

const RANGES: Record<string, { label: string; start: () => string | null }> = {
  "1month": { label: "This month", start: () => startOfMonthYmd(0) },
  "3months": { label: "Last 3 months", start: () => startOfMonthYmd(2) },
  "6months": { label: "Last 6 months", start: () => startOfMonthYmd(5) },
  "1year": { label: "Last 12 months", start: () => startOfMonthYmd(11) },
  all: { label: "All time", start: () => null },
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const item = payload[0]
  return (
    <div className="rounded-xl border bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-lg backdrop-blur">
      <p className="mb-0.5 text-muted-foreground">{item.payload?.fullLabel ?? label ?? item.name}</p>
      <p className="text-sm font-semibold tabular-nums">{formatCurrency(Number(item.value))}</p>
    </div>
  )
}

function Panel({ title, description, children, className = "" }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`surface overflow-hidden ${className}`}>
      <div className="border-b px-5 py-4">
        <h3 className="text-base font-semibold">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <ChartPie className="size-5" aria-hidden />
      </span>
      {text}
    </div>
  )
}

export function ExpenseAnalytics({ expenses }: ExpenseAnalyticsProps) {
  const [timeRange, setTimeRange] = useState("6months")

  const filtered = useMemo(() => {
    const start = RANGES[timeRange].start()
    return start ? expenses.filter((e) => e.date >= start) : expenses
  }, [expenses, timeRange])

  const categoryData = useMemo(() => {
    const totals = new Map<string, number>()
    filtered.forEach((e) => totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount))
    return [...totals.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount)
  }, [filtered])

  // One bar per month, including months with no spending in between.
  const monthlyData = useMemo(() => {
    const totals = new Map<string, number>()
    filtered.forEach((e) => totals.set(monthKey(e.date), (totals.get(monthKey(e.date)) ?? 0) + e.amount))
    const keys = [...totals.keys()].sort()
    if (!keys.length) return []
    const [sy, sm] = keys[0].split("-").map(Number)
    const [ey, em] = keys[keys.length - 1].split("-").map(Number)
    const out: { month: string; label: string; fullLabel: string; amount: number }[] = []
    for (let y = sy, m = sm; y < ey || (y === ey && m <= em); m === 12 ? ((m = 1), y++) : m++) {
      const key = `${y}-${String(m).padStart(2, "0")}`
      out.push({
        month: key,
        label: new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short" }),
        fullLabel: formatMonth(key),
        amount: totals.get(key) ?? 0,
      })
    }
    return out
  }, [filtered])

  // The last 30 days are always shown, whatever range is selected above.
  const dailyData = useMemo(() => {
    const totals = new Map<string, number>()
    expenses.forEach((e) => totals.set(e.date, (totals.get(e.date) ?? 0) + e.amount))
    const now = new Date()
    return Array.from({ length: 30 }, (_, i) => {
      const ymd = toYmd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (29 - i)))
      return {
        date: ymd,
        label: new Date(ymd + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        fullLabel: formatDate(ymd),
        amount: totals.get(ymd) ?? 0,
      }
    })
  }, [expenses])

  const total = filtered.reduce((sum, e) => sum + e.amount, 0)
  const average = filtered.length ? total / filtered.length : 0
  const topCategory = categoryData[0]
  const perMonth = monthlyData.length ? filtered.length / monthlyData.length : 0
  const hasDaily = dailyData.some((d) => d.amount > 0)

  const stats = [
    { label: "Total spent", value: formatCurrency(total), hint: `${filtered.length} transaction${filtered.length === 1 ? "" : "s"}`, icon: Layers, hue: "#6366f1" },
    { label: "Average", value: formatCurrency(average), hint: "Per transaction", icon: TrendingUp, hue: "#14b8a6" },
    {
      label: "Top category",
      value: topCategory?.category ?? "—",
      hint: topCategory ? formatCurrency(topCategory.amount) : "No data",
      icon: topCategory ? categoryIcon(topCategory.category) : Sparkles,
      hue: topCategory ? categoryColor(topCategory.category) : "#94a3b8",
    },
    { label: "Frequency", value: perMonth.toFixed(1), hint: "Expenses per month", icon: Repeat, hue: "#ec4899" },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Analytics</h2>
          <p className="text-sm text-muted-foreground">Where your money goes, and how it changes.</p>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-44 bg-card" aria-label="Time range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(RANGES).map(([value, r]) => (
              <SelectItem key={value} value={value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <StatTile key={s.label} {...s} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Spending by category" description={RANGES[timeRange].label}>
          {categoryData.length === 0 ? (
            <Empty text="No expenses in this period" />
          ) : (
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="relative h-52 w-52 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryData} dataKey="amount" nameKey="category" innerRadius={68} outerRadius={98} paddingAngle={3} cornerRadius={6} stroke="none">
                      {categoryData.map((entry) => (
                        <Cell key={entry.category} fill={categoryColor(entry.category)} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs text-muted-foreground">Total</span>
                  <span className="text-xl font-semibold tracking-tight tabular-nums">{formatCompactCurrency(total)}</span>
                </div>
              </div>
              <ul className="w-full min-w-0 flex-1 space-y-3">
                {categoryData.map((c) => {
                  const pct = total ? (c.amount / total) * 100 : 0
                  return (
                    <li key={c.category} className="flex items-center gap-3">
                      <CategoryChip category={c.category} className="size-8 rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="truncate">{c.category}</span>
                          <span className="shrink-0 tabular-nums text-muted-foreground">
                            <span className="font-medium text-foreground">{formatCurrency(c.amount)}</span> · {pct.toFixed(0)}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: categoryColor(c.category) }} />
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </Panel>

        <Panel title="Monthly spending" description="Total per month">
          {monthlyData.length === 0 ? (
            <Empty text="No expenses in this period" />
          ) : (
            <div className="h-64 text-muted-foreground">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="monthlyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={VIOLET} />
                      <stop offset="100%" stopColor={INDIGO} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "currentColor", fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={formatCompactCurrency} tick={{ fill: "currentColor", fontSize: 12 }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "currentColor", fillOpacity: 0.08 }} />
                  <Bar dataKey="amount" fill="url(#monthlyFill)" radius={[8, 8, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel title="Daily spending" description="Last 30 days" className="lg:col-span-2">
          {!hasDaily ? (
            <Empty text="No spending in the last 30 days" />
          ) : (
            <div className="h-64 text-muted-foreground">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dailyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={VIOLET} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={VIOLET} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="dailyStroke" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={INDIGO} />
                      <stop offset="55%" stopColor={VIOLET} />
                      <stop offset="100%" stopColor={PINK} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} interval={4} tick={{ fill: "currentColor", fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={formatCompactCurrency} tick={{ fill: "currentColor", fontSize: 12 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="amount" stroke="url(#dailyStroke)" strokeWidth={2.5} fill="url(#dailyFill)" dot={false} activeDot={{ r: 5, fill: VIOLET, stroke: "var(--card)", strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
