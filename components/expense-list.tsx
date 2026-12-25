"use client"

import { useMemo, useState } from "react"
import { ArrowRight, Loader2, Receipt, Search, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
import { useToast } from "@/hooks/use-toast"
import { CATEGORIES } from "@/lib/categories"
import { CategoryChip } from "@/components/category-chip"
import { formatCurrency, formatDate, parseYmd, toYmd } from "@/lib/format"
import type { Expense } from "@/lib/types"
import { cn } from "@/lib/utils"

interface ExpenseListProps {
  expenses: Expense[]
  loading: boolean
  onExpenseDeleted: (expenseId: string) => void
  title?: string
  /** Show only the first N expenses (used for the overview). */
  limit?: number
  onViewAll?: () => void
  /** Show search and filters. */
  filterable?: boolean
}

function dayLabel(ymd: string): string {
  const now = new Date()
  if (ymd === toYmd(now)) return "Today"
  if (ymd === toYmd(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return "Yesterday"
  const date = parseYmd(ymd)
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" as const } : {}),
  })
}

export function ExpenseList({ expenses, loading, onExpenseDeleted, title = "Expenses", limit, onViewAll, filterable = false }: ExpenseListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [category, setCategory] = useState("all")
  const [selectedTag, setSelectedTag] = useState("")
  const { toast } = useToast()

  const allTags = useMemo(() => {
    const tags = new Set<string>()
    expenses.forEach((e) => e.tags?.forEach((t) => tags.add(t)))
    return Array.from(tags).sort()
  }, [expenses])

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return expenses.filter((e) => {
      const matchesSearch =
        !q ||
        e.description.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        (e.notes ?? "").toLowerCase().includes(q) ||
        (e.tags ?? []).some((t) => t.includes(q))
      const matchesCategory = category === "all" || e.category === category
      const matchesTag = !selectedTag || e.tags?.includes(selectedTag)
      return matchesSearch && matchesCategory && matchesTag
    })
  }, [expenses, searchTerm, category, selectedTag])

  const visible = limit ? filtered.slice(0, limit) : filtered

  // Group by day (the list is already newest first) so each day shows its own total.
  const groups = useMemo(() => {
    const out: { date: string; items: Expense[]; total: number }[] = []
    visible.forEach((e) => {
      const last = out[out.length - 1]
      if (last && last.date === e.date) {
        last.items.push(e)
        last.total += e.amount
      } else out.push({ date: e.date, items: [e], total: e.amount })
    })
    return out
  }, [visible])
  const total = filtered.reduce((sum, e) => sum + e.amount, 0)
  const hasFilters = !!searchTerm || category !== "all" || !!selectedTag

  const confirmDelete = async () => {
    if (!pendingDelete) return
    const expense = pendingDelete
    setDeletingId(expense.id)
    try {
      const response = await fetch(`/api/expenses/${expense.id}`, { method: "DELETE", credentials: "include" })
      if (!response.ok) throw new Error("Failed to delete expense")
      onExpenseDeleted(expense.id)
      toast({ title: "Expense deleted", description: expense.description })
    } catch (error) {
      console.error("Error deleting expense:", error)
      toast({ title: "Couldn't delete expense", description: "Please try again.", variant: "destructive" })
    } finally {
      setDeletingId(null)
      setPendingDelete(null)
    }
  }

  return (
    <section className="surface overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {loading
              ? "Loading…"
              : expenses.length === 0
                ? "Nothing here yet"
                : filterable
                  ? `${filtered.length} of ${expenses.length} · ${formatCurrency(total)}`
                  : `Latest ${Math.min(limit ?? expenses.length, expenses.length)} of ${expenses.length}`}
          </p>
        </div>
        {onViewAll && expenses.length > (limit ?? 0) && (
          <Button variant="ghost" size="sm" onClick={onViewAll} className="text-muted-foreground">
            View all <ArrowRight />
          </Button>
        )}
      </div>

      {filterable && expenses.length > 0 && (
        <div className="space-y-3 border-b px-5 py-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search description, notes or tags" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9" />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full sm:w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {allTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tag ? "" : tag)}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                    selectedTag === tag ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <ul className="divide-y">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="flex items-center gap-3.5 px-5 py-3.5">
              <Skeleton className="size-10 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-4 w-20" />
            </li>
          ))}
        </ul>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Receipt className="size-5" />
          </div>
          <p className="font-medium">{expenses.length === 0 ? "No expenses yet" : "No matching expenses"}</p>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            {expenses.length === 0 ? "Add your first expense and it will show up here." : "Try a different search or clear the filters."}
          </p>
          {hasFilters && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSearchTerm("")
                setCategory("all")
                setSelectedTag("")
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <div>
          {groups.map((group) => (
            <div key={group.date}>
              <div className="flex items-center justify-between border-y bg-muted/50 px-5 py-1.5 text-xs font-medium text-muted-foreground first:border-t-0">
                <span>{dayLabel(group.date)}</span>
                <span className="tabular-nums">{formatCurrency(group.total)}</span>
              </div>
              <ul className="divide-y divide-border/60">
                {group.items.map((expense) => (
                  <li key={expense.id} className="group flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-accent/40">
                    <CategoryChip category={expense.category} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{expense.description}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
                        <span>{expense.category}</span>
                        {expense.tags?.map((tag) => (
                          <span key={tag} className="rounded-full bg-secondary px-2 py-px text-[11px] text-secondary-foreground">
                            {tag}
                          </span>
                        ))}
                      </p>
                      {expense.notes && <p className="mt-1 line-clamp-1 text-xs text-muted-foreground/80">{expense.notes}</p>}
                    </div>
                    <p className="shrink-0 text-[15px] font-semibold tabular-nums">{formatCurrency(expense.amount)}</p>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${expense.description}`}
                      disabled={deletingId === expense.id}
                      onClick={() => setPendingDelete(expense)}
                      className="size-8 shrink-0 text-muted-foreground opacity-100 hover:bg-destructive/10 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      {deletingId === expense.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete && `${pendingDelete.description} · ${formatCurrency(pendingDelete.amount)} will be removed permanently.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-white hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
