"use client"

import type React from "react"
import { useCallback, useEffect, useState } from "react"
import { Loader2, Pencil, PiggyBank, Plus, Target, Trash2, TriangleAlert, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { CategoryChip } from "@/components/category-chip"
import { StatTile } from "@/components/stat-tile"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { CATEGORIES, categoryColor } from "@/lib/categories"
import { formatCurrency, startOfMonthYmd, startOfYearYmd } from "@/lib/format"
import type { Budget, Expense } from "@/lib/types"
import { cn } from "@/lib/utils"

interface BudgetManagerProps {
  expenses: Expense[]
  onBudgetChange: () => void
}

const emptyForm = { category: "", amount: "", period: "monthly" }

export function BudgetManager({ expenses, onBudgetChange }: BudgetManagerProps) {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Budget | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Budget | null>(null)
  const { toast } = useToast()

  const fetchBudgets = useCallback(async () => {
    try {
      const data = await api.get<Budget[]>("/budgets")
      setBudgets(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error("Error fetching budgets:", error)
      toast({ title: "Couldn't load budgets", description: "Please refresh the page.", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchBudgets()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const calculateSpent = (category: string, period: string) => {
    const start = period === "monthly" ? startOfMonthYmd(0) : startOfYearYmd()
    return expenses.filter((e) => e.category === category && e.date >= start).reduce((total, e) => total + e.amount, 0)
  }

  // Yearly budgets are left out of the money totals: adding them to monthly ones would mean nothing.
  const monthly = budgets.filter((b) => b.period === "monthly")
  const monthlyLimit = monthly.reduce((sum, b) => sum + b.amount, 0)
  const monthlyLeft = monthlyLimit - monthly.reduce((sum, b) => sum + calculateSpent(b.category, b.period), 0)
  const needAttention = budgets.filter((b) => b.amount > 0 && calculateSpent(b.category, b.period) / b.amount >= 0.8).length

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (budget: Budget) => {
    setEditing(budget)
    setForm({ category: budget.category, amount: String(budget.amount), period: budget.period })
    setDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const amount = Number.parseFloat(form.amount)
    if (!form.category || !Number.isFinite(amount) || amount <= 0) {
      toast({ title: "Check the form", description: "Choose a category and an amount above zero.", variant: "destructive" })
      return
    }

    setSaving(true)
    try {
      await api.post("/budgets", { category: form.category, amount, period: form.period })
      await fetchBudgets()
      onBudgetChange()
      setDialogOpen(false)
      toast({ title: editing ? "Budget updated" : "Budget created", description: form.category })
    } catch (error) {
      toast({
        title: "Couldn't save budget",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!pendingDelete) return
    const budget = pendingDelete
    try {
      await api.delete(`/budgets/${budget.id}`)
      await fetchBudgets()
      onBudgetChange()
      toast({ title: "Budget deleted", description: budget.category })
    } catch (error) {
      toast({ title: "Couldn't delete budget", description: "Please try again.", variant: "destructive" })
    } finally {
      setPendingDelete(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Budgets</h2>
          <p className="text-sm text-muted-foreground">Set spending limits and see how much is left.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus /> Add budget
        </Button>
      </div>

      {(loading || budgets.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile
            label="Monthly limits"
            value={monthly.length ? formatCurrency(monthlyLimit) : "—"}
            hint={monthly.length ? `Across ${monthly.length} budget${monthly.length === 1 ? "" : "s"}` : "No monthly budgets"}
            icon={Target}
            hue="#6366f1"
            loading={loading}
          />
          <StatTile
            label={monthlyLeft < 0 ? "Over this month" : "Left this month"}
            value={monthly.length ? formatCurrency(Math.abs(monthlyLeft)) : "—"}
            hint={monthly.length ? "Monthly budgets combined" : "No monthly budgets"}
            icon={Wallet}
            hue={monthlyLeft < 0 ? "#f43f5e" : "#14b8a6"}
            loading={loading}
          />
          <StatTile
            label="Need attention"
            value={String(needAttention)}
            hint={needAttention ? "80% used or more" : "Every budget is on track"}
            icon={TriangleAlert}
            hue={needAttention ? "#f59e0b" : "#10b981"}
            loading={loading}
          />
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-[1.25rem]" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="surface flex flex-col items-center px-6 py-16 text-center">
          <div
            className="mb-4 flex size-14 items-center justify-center rounded-2xl text-white shadow-[0_12px_26px_-10px_rgb(124_58_237/0.7)]"
            style={{ backgroundImage: "var(--grad-brand)" }}
          >
            <PiggyBank className="size-6" aria-hidden />
          </div>
          <p className="font-medium">No budgets yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">Create a monthly or yearly limit for a category to track your progress.</p>
          <Button className="mt-4" onClick={openCreate}>
            <Plus /> Create budget
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {budgets.map((budget) => {
            const spent = calculateSpent(budget.category, budget.period)
            const ratio = budget.amount > 0 ? spent / budget.amount : 0
            const percent = Math.min(ratio * 100, 100)
            const over = ratio >= 1
            const warn = ratio >= 0.8 && !over
            const remaining = budget.amount - spent
            const color = categoryColor(budget.category)
            const barColor = over ? "var(--destructive)" : warn ? "var(--warning)" : color

            return (
              <div
                key={budget.id}
                className="surface group relative overflow-hidden p-5"
                style={{ backgroundImage: `radial-gradient(180px 120px at 0% 0%, color-mix(in srgb, ${color} 14%, transparent), transparent)` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <CategoryChip category={budget.category} />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold">{budget.category}</h3>
                      <p className="mt-0.5 text-xs capitalize text-muted-foreground">{budget.period}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                    <Button variant="ghost" size="icon" className="size-8 text-muted-foreground" onClick={() => openEdit(budget)} aria-label={`Edit ${budget.category} budget`}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setPendingDelete(budget)} aria-label={`Delete ${budget.category} budget`}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-2">
                  <p className="text-2xl font-semibold tracking-tight tabular-nums">{formatCurrency(spent)}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">of {formatCurrency(budget.amount)}</p>
                </div>

                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${budget.category} budget used`} aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${percent}%`, backgroundImage: `linear-gradient(90deg, color-mix(in srgb, ${barColor} 65%, white), ${barColor})` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className={cn(over ? "font-medium text-destructive" : "text-muted-foreground")}>
                    {remaining < 0 ? `${formatCurrency(-remaining)} over budget` : `${formatCurrency(remaining)} left`}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 font-medium"
                    style={{
                      color: `color-mix(in srgb, ${barColor} 60%, var(--foreground))`,
                      backgroundColor: `color-mix(in srgb, ${barColor} 14%, transparent)`,
                    }}
                  >
                    {(ratio * 100).toFixed(0)}% used
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit budget" : "New budget"}</DialogTitle>
            <DialogDescription>
              {editing ? "Update the limit or period for this category." : "Choose a category and set a spending limit."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="budget-category">Category</Label>
              <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })} disabled={!!editing}>
                <SelectTrigger id="budget-category" className="w-full">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      <span className="size-2 rounded-full" style={{ backgroundColor: categoryColor(category) }} />
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="budget-amount">Limit</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
                  <Input
                    id="budget-amount"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="pl-7 tabular-nums"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="budget-period">Period</Label>
                <Select value={form.period} onValueChange={(value) => setForm({ ...form, period: value })}>
                  <SelectTrigger id="budget-period" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="animate-spin" />}
                {editing ? "Save changes" : "Create budget"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this budget?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete && `The ${pendingDelete.period} budget for ${pendingDelete.category} will be removed. Your expenses are not affected.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
