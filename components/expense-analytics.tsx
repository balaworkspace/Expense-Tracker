"use client"

import { useMemo, useState } from "react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { categoryColor } from "@/lib/categories"
import { formatCompactCurrency, formatCurrency, formatDate, formatMonth, monthKey, startOfMonthYmd, toYmd } from "@/lib/format"
import type { Expense } from "@/lib/types"

interface ExpenseAnalyticsProps {
  expenses: Expense[]
}

const ACCENT = "#6366f1"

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
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-0.5 text-muted-foreground">{item.payload?.fullLabel ?? label ?? item.name}</p>
      <p className="text-sm font-semibold tabular-nums">{formatCurrency(Number(item.value))}</p>
    </div>
  )
}

function Panel({ title, description, children, className = "" }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border bg-card shadow-xs ${className}`}>
      <div className="border-b px-5 py-4">
        <h3 className="text-base font-semibold">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

function Empty({ text }: { text: string }) {
  return <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">{text}</div>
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
    { label: "Total spent", value: formatCurrency(total), hint: `${filtered.length} transaction${filtered.length === 1 ? "" : "s"}` },
    { label: "Average", value: formatCurrency(average), hint: "Per transaction" },
    { label: "Top category", value: topCategory?.category ?? "—", hint: topCategory ? formatCurrency(topCategory.amount) : "No data" },
    { label: "Frequency", value: perMonth.toFixed(1), hint: "Expenses per month" },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Analytics</h2>
          <p className="text-sm text-muted-foreground">Where your money goes, and how it changes.</p>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-44">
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

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-5 shadow-xs">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className="mt-1.5 truncate text-xl font-semibold tracking-tight tabular-nums">{s.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{s.hint}</p>
          </div>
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
                    <Pie data={categoryData} dataKey="amount" nameKey="category" innerRadius={64} outerRadius={96} paddingAngle={2} stroke="none">
                      {categoryData.map((entry) => (
                        <Cell key={entry.category} fill={categoryColor(entry.category)} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xs text-muted-foreground">Total</span>
                  <span className="text-base font-semibold tabular-nums">{formatCompactCurrency(total)}</span>
                </div>
              </div>
              <ul className="w-full min-w-0 flex-1 space-y-3">
                {categoryData.map((c) => {
                  const pct = total ? (c.amount / total) * 100 : 0
                  return (
                    <li key={c.category}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: categoryColor(c.category) }} />
                          <span className="truncate">{c.category}</span>
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          <span className="font-medium text-foreground">{formatCurrency(c.amount)}</span> · {pct.toFixed(0)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: categoryColor(c.category) }} />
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
                  <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "currentColor", fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={formatCompactCurrency} tick={{ fill: "currentColor", fontSize: 12 }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "currentColor", fillOpacity: 0.08 }} />
                  <Bar dataKey="amount" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={44} />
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
                      <stop offset="0%" stopColor={ACCENT} stopOpacity={0.28} />
                      <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} interval={4} tick={{ fill: "currentColor", fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={formatCompactCurrency} tick={{ fill: "currentColor", fontSize: 12 }} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="amount" stroke={ACCENT} strokeWidth={2} fill="url(#dailyFill)" dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
