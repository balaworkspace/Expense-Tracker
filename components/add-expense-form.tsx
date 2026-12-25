"use client"

import type React from "react"
import { useState } from "react"
import { Loader2, Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { CATEGORIES, categoryColor } from "@/lib/categories"
import { todayYmd } from "@/lib/format"
import type { Expense } from "@/lib/types"

interface AddExpenseFormProps {
  onExpenseAdded: (expense: Expense) => void
}

const emptyForm = () => ({ description: "", amount: "", category: "", date: todayYmd(), notes: "" })

export function AddExpenseForm({ onExpenseAdded }: AddExpenseFormProps) {
  const [formData, setFormData] = useState(emptyForm)
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  const commitTag = () => {
    const tag = tagInput.trim().toLowerCase().replace(/,$/, "")
    if (tag && !tags.includes(tag) && tags.length < 20) setTags([...tags, tag])
    setTagInput("")
  }

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      commitTag()
    } else if (e.key === "Backspace" && !tagInput && tags.length) {
      setTags(tags.slice(0, -1))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const amount = Number.parseFloat(formData.amount)
    if (!formData.description.trim() || !formData.category || !Number.isFinite(amount) || amount <= 0) {
      toast({
        title: "Check the form",
        description: "Add a description, a category and an amount above zero.",
        variant: "destructive",
      })
      return
    }

    // Include a tag that was typed but not yet confirmed with Enter.
    const pending = tagInput.trim().toLowerCase().replace(/,$/, "")
    const allTags = pending && !tags.includes(pending) ? [...tags, pending] : tags

    setIsLoading(true)
    try {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          description: formData.description.trim(),
          amount,
          category: formData.category,
          date: formData.date || todayYmd(),
          tags: allTags,
          notes: formData.notes,
        }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || "Failed to add expense")

      onExpenseAdded(data)
      setFormData(emptyForm())
      setTags([])
      setTagInput("")
      toast({ title: "Expense added", description: `${data.description} saved.` })
    } catch (error) {
      toast({
        title: "Couldn't add expense",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="surface overflow-hidden">
      <div className="flex items-center gap-3 border-b px-5 py-4">
        <span className="flex size-9 items-center justify-center rounded-xl text-white shadow-sm" style={{ backgroundImage: "var(--grad-primary)" }}>
          <Plus className="size-[18px]" aria-hidden />
        </span>
        <div>
          <h2 className="text-base font-semibold">Add expense</h2>
          <p className="text-sm text-muted-foreground">Log a new transaction.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="space-y-1.5">
          <Label htmlFor="description">Description</Label>
          <Input
            id="description"
            placeholder="e.g. Lunch with team"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            maxLength={200}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="amount">Amount</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
              <Input
                id="amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="pl-7 tabular-nums"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              max="9999-12-31"
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="category">Category</Label>
          <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
            <SelectTrigger id="category" className="w-full">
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

        <div className="space-y-1.5">
          <Label htmlFor="tags">
            Tags <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-input bg-transparent px-2 py-1.5 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
            {tags.map((tag) => (
              <span key={tag} className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-xs font-medium">
                {tag}
                <button type="button" onClick={() => setTags(tags.filter((t) => t !== tag))} aria-label={`Remove ${tag}`} className="text-muted-foreground hover:text-foreground">
                  <X className="size-3" />
                </button>
              </span>
            ))}
            <input
              id="tags"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              onBlur={commitTag}
              placeholder={tags.length ? "" : "Type and press Enter"}
              className="min-w-[8rem] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="notes">
            Notes <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id="notes"
            placeholder="Anything worth remembering"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="min-h-[72px] resize-none"
            maxLength={1000}
          />
        </div>

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? <Loader2 className="animate-spin" /> : <Plus />}
          {isLoading ? "Adding…" : "Add expense"}
        </Button>
      </form>
    </section>
  )
}
