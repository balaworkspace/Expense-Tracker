"use client"

import { useMemo, useState } from "react"
import { Download, FileSpreadsheet, FileText, Loader2, SearchX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { CategoryChip } from "@/components/category-chip"
import { escapeHtml, formatCurrency, formatDate, startOfMonthYmd, todayYmd } from "@/lib/format"
import type { Expense } from "@/lib/types"

interface ExportManagerProps {
  expenses: Expense[]
}

const FORMATS = [
  { value: "csv", label: "CSV", hint: "For spreadsheets", icon: FileSpreadsheet, hue: "#10b981" },
  { value: "pdf", label: "PDF", hint: "Printable report", icon: FileText, hue: "#ec4899" },
] as const

/** Stop spreadsheet apps from running cell text that starts with = + - @ as a formula. */
function csvCell(value: unknown): string {
  let text = String(value ?? "")
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function ExportManager({ expenses }: ExportManagerProps) {
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv")
  const [dateRange, setDateRange] = useState("all")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [isExporting, setIsExporting] = useState(false)
  const { toast } = useToast()

  const categories = useMemo(() => Array.from(new Set(expenses.map((e) => e.category))).sort(), [expenses])

  const filteredExpenses = useMemo(() => {
    let list = [...expenses]

    // Dates are plain "YYYY-MM-DD" strings, so they compare correctly as strings.
    const monthsBack: Record<string, number> = { "1month": 0, "3months": 2, "6months": 5, "1year": 11 }
    if (dateRange in monthsBack) {
      const start = startOfMonthYmd(monthsBack[dateRange])
      list = list.filter((e) => e.date >= start)
    } else if (dateRange === "custom") {
      if (startDate) list = list.filter((e) => e.date >= startDate)
      if (endDate) list = list.filter((e) => e.date <= endDate)
    }

    if (selectedCategory !== "all") list = list.filter((e) => e.category === selectedCategory)

    return list.sort((a, b) => b.date.localeCompare(a.date))
  }, [expenses, dateRange, startDate, endDate, selectedCategory])

  const totalAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0)

  const download = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    link.style.display = "none"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const exportToCSV = (data: Expense[]) => {
    const headers = ["Date", "Description", "Amount (INR)", "Category", "Tags", "Notes"]
    const rows = data.map((e) =>
      [e.date, csvCell(e.description), e.amount.toFixed(2), csvCell(e.category), csvCell(e.tags?.join("; ")), csvCell(e.notes)].join(","),
    )
    // The BOM makes Excel read the file as UTF-8.
    const blob = new Blob(["\ufeff" + [headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" })
    download(blob, `expenses_${todayYmd()}.csv`)
  }

  const exportToPDF = (data: Expense[]) => {
    const total = data.reduce((sum, e) => sum + e.amount, 0)
    const range = data.length > 0 ? `${formatDate(data[data.length - 1].date)} to ${formatDate(data[0].date)}` : "N/A"

    // Every user-provided value goes through escapeHtml so text like "<b>" or "&" can't break the page or inject markup.
    const rows = data
      .map(
        (e) => `
          <tr>
            <td>${escapeHtml(formatDate(e.date))}</td>
            <td>${escapeHtml(e.description)}</td>
            <td>${escapeHtml(e.category)}</td>
            <td class="amount">${escapeHtml(formatCurrency(e.amount))}</td>
            <td class="muted">${escapeHtml(e.tags?.join(", "))}</td>
            <td class="muted notes">${escapeHtml(e.notes)}</td>
          </tr>`,
      )
      .join("")

    const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Expense report</title>
    <style>
      body { font-family: "Segoe UI", Arial, sans-serif; margin: 32px; color: #0f1226; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      h1 { font-size: 22px; margin: 0 0 4px; color: #4f46e5; }
      .sub { color: #667085; font-size: 13px; margin-bottom: 24px; }
      .summary { display: flex; gap: 32px; margin-bottom: 24px; padding: 16px 20px; background: linear-gradient(135deg, #4f46e5, #7c3aed 52%, #db2777); color: #fff; border-radius: 12px; font-size: 13px; }
      .summary strong { display: block; font-size: 17px; margin-top: 2px; }
      table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      th, td { border-bottom: 1px solid #e4e7ee; padding: 8px 6px; text-align: left; vertical-align: top; }
      th { background: #eceef8; color: #3b2fd0; font-weight: 600; }
      .amount { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
      th.amount { text-align: right; }
      .muted { color: #667085; }
      .notes { max-width: 220px; word-wrap: break-word; }
    </style>
  </head>
  <body>
    <h1>Expense report</h1>
    <div class="sub">Generated on ${escapeHtml(formatDate(todayYmd()))}</div>
    <div class="summary">
      <div>Total<strong>${escapeHtml(formatCurrency(total))}</strong></div>
      <div>Transactions<strong>${data.length}</strong></div>
      <div>Period<strong>${escapeHtml(range)}</strong></div>
    </div>
    <table>
      <thead>
        <tr><th>Date</th><th>Description</th><th>Category</th><th class="amount">Amount</th><th>Tags</th><th>Notes</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </body>
</html>`

    const printWindow = window.open("", "_blank")
    if (!printWindow) throw new Error("Your browser blocked the pop-up. Allow pop-ups for this site and try again.")
    printWindow.document.write(html)
    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => {
      printWindow.print()
    }, 300)
  }

  const handleExport = () => {
    setIsExporting(true)
    try {
      if (filteredExpenses.length === 0) {
        toast({ title: "Nothing to export", description: "No expenses match your filters.", variant: "destructive" })
        return
      }
      if (exportFormat === "csv") {
        exportToCSV(filteredExpenses)
        toast({ title: "CSV downloaded", description: `${filteredExpenses.length} expenses exported.` })
      } else {
        exportToPDF(filteredExpenses)
        toast({ title: "Report opened", description: "Choose “Save as PDF” in the print dialog." })
      }
    } catch (error) {
      console.error("Export error:", error)
      toast({
        title: "Export failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Export</h2>
        <p className="text-sm text-muted-foreground">Download your expenses as a spreadsheet or a printable report.</p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
        <section className="surface overflow-hidden lg:col-span-2">
          <div className="border-b px-5 py-4">
            <h3 className="text-base font-semibold">Settings</h3>
          </div>
          <div className="space-y-4 p-5">
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium leading-none">Format</legend>
              <div className="grid grid-cols-2 gap-3">
                {FORMATS.map(({ value, label, hint, icon: Icon, hue }) => (
                  <label
                    key={value}
                    className="relative cursor-pointer rounded-xl border bg-background/60 p-3.5 transition-colors hover:bg-accent/40 has-[:checked]:border-primary has-[:checked]:bg-accent/60 has-[:checked]:ring-1 has-[:checked]:ring-primary has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50"
                  >
                    <input
                      type="radio"
                      name="export-format"
                      value={value}
                      checked={exportFormat === value}
                      onChange={() => setExportFormat(value)}
                      className="sr-only"
                    />
                    <span
                      className="flex size-9 items-center justify-center rounded-lg text-white"
                      style={{ backgroundImage: `linear-gradient(135deg, ${hue}, color-mix(in srgb, ${hue} 62%, #1e1b4b))` }}
                    >
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <span className="mt-3 block text-sm font-semibold">{label}</span>
                    <span className="block text-xs text-muted-foreground">{hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <Label>Date range</Label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All time</SelectItem>
                  <SelectItem value="1month">This month</SelectItem>
                  <SelectItem value="3months">Last 3 months</SelectItem>
                  <SelectItem value="6months">Last 6 months</SelectItem>
                  <SelectItem value="1year">Last 12 months</SelectItem>
                  <SelectItem value="custom">Custom range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {dateRange === "custom" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="export-from">From</Label>
                  <Input id="export-from" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="export-to">To</Label>
                  <Input id="export-to" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button onClick={handleExport} disabled={isExporting || filteredExpenses.length === 0} className="h-11 w-full">
              {isExporting ? <Loader2 className="animate-spin" /> : <Download />}
              Export {exportFormat.toUpperCase()}
            </Button>
          </div>
        </section>

        <section className="surface overflow-hidden lg:col-span-3">
          <div className="aurora flex flex-wrap items-end justify-between gap-3 px-5 py-5 text-white">
            <div>
              <h3 className="text-sm font-medium text-white/80">Preview</h3>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{formatCurrency(totalAmount)}</p>
            </div>
            <span className="rounded-full bg-[#1e1b4b]/50 px-2.5 py-1 text-xs font-medium tabular-nums">
              {filteredExpenses.length} expense{filteredExpenses.length === 1 ? "" : "s"}
            </span>
          </div>
          {filteredExpenses.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <SearchX className="size-5" aria-hidden />
              </span>
              {expenses.length === 0 ? "Add an expense first, then export it here" : "No expenses match these filters"}
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {filteredExpenses.slice(0, 6).map((e) => (
                <li key={e.id} className="flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-accent/40">
                  <CategoryChip category={e.category} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{e.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.category} · {formatDate(e.date)}
                    </p>
                  </div>
                  <p className="shrink-0 text-[15px] font-semibold tabular-nums">{formatCurrency(e.amount)}</p>
                </li>
              ))}
              {filteredExpenses.length > 6 && (
                <li className="px-5 py-3 text-center text-xs text-muted-foreground">and {filteredExpenses.length - 6} more</li>
              )}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
