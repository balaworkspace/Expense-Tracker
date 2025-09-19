"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Trash2, Receipt, Calendar, TrendingDown, Tag, StickyNote, Search, Filter } from "lucide-react"
import { useState, useMemo } from "react"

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

interface ExpenseListProps {
  expenses: Expense[]
  loading: boolean
  onExpenseDeleted: (expenseId: string) => void
  showTitle?: boolean
}

const categoryColors: Record<string, string> = {
  "Food & Dining":
    "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800",
  Transportation:
    "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800",
  Shopping:
    "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800",
  Entertainment:
    "bg-pink-100 text-pink-700 border-pink-200 dark:bg-pink-900/30 dark:text-pink-300 dark:border-pink-800",
  "Bills & Utilities":
    "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800",
  Healthcare:
    "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800",
  Travel: "bg-cyan-100 text-cyan-700 border-cyan-200 dark:bg-cyan-900/30 dark:text-cyan-300 dark:border-cyan-800",
  Education:
    "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800",
  Other: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/30 dark:text-slate-300 dark:border-slate-700",
}

export function ExpenseList({ expenses, loading, onExpenseDeleted, showTitle = true }: ExpenseListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedTag, setSelectedTag] = useState("")
  const { toast } = useToast()

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const matchesSearch =
        expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        expense.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (expense.notes && expense.notes.toLowerCase().includes(searchTerm.toLowerCase()))

      const matchesTag = !selectedTag || (expense.tags && expense.tags.includes(selectedTag))

      return matchesSearch && matchesTag
    })
  }, [expenses, searchTerm, selectedTag])

  // Get all unique tags from expenses
  const allTags = useMemo(() => {
    const tags = new Set<string>()
    expenses.forEach((expense) => {
      if (expense.tags) {
        expense.tags.forEach((tag) => tags.add(tag))
      }
    })
    return Array.from(tags).sort()
  }, [expenses])

  const handleDelete = async (expenseId: string) => {
    setDeletingId(expenseId)

    try {
      const response = await fetch(`http://localhost:5000/api/expenses/${expenseId}`, {
        method: "DELETE",
        credentials: "include",
      })

      if (response.ok) {
        onExpenseDeleted(expenseId)
        toast({
          title: "Success",
          description: "Expense deleted successfully!",
        })
      } else {
        throw new Error("Failed to delete expense")
      }
    } catch (error) {
      console.error("Error deleting expense:", error)
      toast({
        title: "Error",
        description: "Failed to delete expense. Please try again.",
        variant: "destructive",
      })
    } finally {
      setDeletingId(null)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  if (loading) {
    return (
      <Card className="border-0 shadow-lg bg-card/95 backdrop-blur-sm">
        {showTitle && (
          <CardHeader className="bg-gradient-to-r from-muted/50 to-muted/30 rounded-t-lg">
            <CardTitle className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-emerald-600 rounded-xl flex items-center justify-center">
                <Receipt className="h-5 w-5 text-white" />
              </div>
              Recent Expenses
            </CardTitle>
          </CardHeader>
        )}
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="text-muted-foreground">Loading expenses...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-0 shadow-lg bg-card/95 backdrop-blur-sm">
      {showTitle && (
        <CardHeader className="bg-gradient-to-r from-muted/50 to-muted/30 rounded-t-lg">
          <CardTitle className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-emerald-600 rounded-xl flex items-center justify-center">
              <Receipt className="h-5 w-5 text-white" />
            </div>
            Recent Expenses
          </CardTitle>
          <CardDescription>
            {expenses.length === 0
              ? "No expenses yet"
              : `${filteredExpenses.length} of ${expenses.length} expense${expenses.length !== 1 ? "s" : ""}`}
          </CardDescription>
        </CardHeader>
      )}
      <CardContent className="p-6">
        {expenses.length > 0 && (
          <div className="space-y-4 mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search expenses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {allTags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={selectedTag === "" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedTag("")}
                  className="h-8"
                >
                  <Filter className="h-3 w-3 mr-1" />
                  All
                </Button>
                {allTags.map((tag) => (
                  <Button
                    key={tag}
                    variant={selectedTag === tag ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedTag(selectedTag === tag ? "" : tag)}
                    className="h-8"
                  >
                    <Tag className="h-3 w-3 mr-1" />
                    {tag}
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}

        {filteredExpenses.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-r from-muted to-muted/60 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <TrendingDown className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold mb-2">
              {expenses.length === 0 ? "No expenses recorded yet" : "No matching expenses found"}
            </h3>
            <p className="text-muted-foreground">
              {expenses.length === 0
                ? "Add your first expense to get started tracking your spending!"
                : "Try adjusting your search or filter criteria."}
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredExpenses.map((expense) => (
              <div
                key={expense.id}
                className="flex items-start justify-between p-4 border rounded-xl hover:bg-muted/30 transition-all duration-200 group"
              >
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-3">
                    <h4 className="font-semibold truncate">{expense.description}</h4>
                    <Badge
                      variant="secondary"
                      className={`${categoryColors[expense.category] || categoryColors["Other"]} border font-medium`}
                    >
                      {expense.category}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    {formatDate(expense.date)}
                  </div>

                  {expense.tags && expense.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {expense.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          <Tag className="h-2 w-2 mr-1" />
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {expense.notes && (
                    <div className="flex items-start gap-2 text-sm text-muted-foreground bg-muted/50 p-2 rounded">
                      <StickyNote className="h-3 w-3 mt-0.5 flex-shrink-0" />
                      <p className="text-xs">{expense.notes}</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-4 ml-4">
                  <div className="text-right">
                    <div className="font-bold text-xl">${expense.amount.toFixed(2)}</div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(expense.id)}
                    disabled={deletingId === expense.id}
                    className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 opacity-0 group-hover:opacity-100 transition-all duration-200 w-9 h-9 p-0"
                  >
                    {deletingId === expense.id ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
