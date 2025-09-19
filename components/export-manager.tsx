"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import { Download, FileText, FileSpreadsheet, Calendar, Filter } from "lucide-react"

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

interface ExportManagerProps {
  expenses: Expense[]
}

export function ExportManager({ expenses }: ExportManagerProps) {
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf">("csv")
  const [dateRange, setDateRange] = useState("all")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [isExporting, setIsExporting] = useState(false)
  const { toast } = useToast()

  const categories = Array.from(new Set(expenses.map((expense) => expense.category))).sort()

  const getFilteredExpenses = () => {
    let filtered = [...expenses]

    // Filter by date range
    if (dateRange !== "all") {
      const now = new Date()
      let startFilterDate: Date

      switch (dateRange) {
        case "1month":
          startFilterDate = new Date(now.getFullYear(), now.getMonth(), 1)
          break
        case "3months":
          startFilterDate = new Date(now.getFullYear(), now.getMonth() - 2, 1)
          break
        case "6months":
          startFilterDate = new Date(now.getFullYear(), now.getMonth() - 5, 1)
          break
        case "1year":
          startFilterDate = new Date(now.getFullYear() - 1, now.getMonth(), 1)
          break
        case "custom":
          if (startDate && endDate) {
            filtered = filtered.filter((expense) => {
              const expenseDate = new Date(expense.date)
              return expenseDate >= new Date(startDate) && expenseDate <= new Date(endDate)
            })
          }
          break
        default:
          startFilterDate = new Date(0)
      }

      if (dateRange !== "custom" && startFilterDate) {
        filtered = filtered.filter((expense) => new Date(expense.date) >= startFilterDate)
      }
    }

    // Filter by category
    if (selectedCategory !== "all") {
      filtered = filtered.filter((expense) => expense.category === selectedCategory)
    }

    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  const exportToCSV = (data: Expense[]) => {
    const headers = ["Date", "Description", "Amount", "Category", "Tags", "Notes"]
    const csvContent = [
      headers.join(","),
      ...data.map((expense) =>
        [
          expense.date,
          `"${expense.description.replace(/"/g, '""')}"`,
          expense.amount.toFixed(2),
          `"${expense.category}"`,
          `"${expense.tags?.join("; ") || ""}"`,
          `"${expense.notes?.replace(/"/g, '""') || ""}"`,
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `expenses_${new Date().toISOString().split("T")[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const exportToPDF = (data: Expense[]) => {
    // Create a simple HTML structure for PDF generation
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Expense Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { margin-bottom: 30px; padding: 15px; background-color: #f5f5f5; border-radius: 5px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .amount { text-align: right; }
            .tags { font-size: 0.9em; color: #666; }
            .notes { font-size: 0.9em; color: #666; max-width: 200px; word-wrap: break-word; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Expense Report</h1>
            <p>Generated on ${new Date().toLocaleDateString()}</p>
          </div>
          
          <div class="summary">
            <h3>Summary</h3>
            <p><strong>Total Expenses:</strong> $${data.reduce((sum, expense) => sum + expense.amount, 0).toFixed(2)}</p>
            <p><strong>Number of Transactions:</strong> ${data.length}</p>
            <p><strong>Date Range:</strong> ${data.length > 0 ? `${data[data.length - 1].date} to ${data[0].date}` : "N/A"}</p>
          </div>

          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Tags</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              ${data
                .map(
                  (expense) => `
                <tr>
                  <td>${new Date(expense.date).toLocaleDateString()}</td>
                  <td>${expense.description}</td>
                  <td>${expense.category}</td>
                  <td class="amount">$${expense.amount.toFixed(2)}</td>
                  <td class="tags">${expense.tags?.join(", ") || ""}</td>
                  <td class="notes">${expense.notes || ""}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
        </body>
      </html>
    `

    // Create a new window and print
    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(htmlContent)
      printWindow.document.close()
      printWindow.focus()

      // Wait for content to load then print
      setTimeout(() => {
        printWindow.print()
        printWindow.close()
      }, 250)
    }
  }

  const handleExport = async () => {
    setIsExporting(true)

    try {
      const filteredData = getFilteredExpenses()

      if (filteredData.length === 0) {
        toast({
          title: "No Data",
          description: "No expenses match your filter criteria.",
          variant: "destructive",
        })
        return
      }

      if (exportFormat === "csv") {
        exportToCSV(filteredData)
        toast({
          title: "Export Successful",
          description: `Exported ${filteredData.length} expenses to CSV file.`,
        })
      } else {
        exportToPDF(filteredData)
        toast({
          title: "Export Successful",
          description: `Generated PDF report with ${filteredData.length} expenses.`,
        })
      }
    } catch (error) {
      console.error("Export error:", error)
      toast({
        title: "Export Failed",
        description: "There was an error exporting your data. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsExporting(false)
    }
  }

  const filteredExpenses = getFilteredExpenses()
  const totalAmount = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent">
          Export Data
        </h2>
        <p className="text-muted-foreground">Export your expense data as CSV or PDF files</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5 text-blue-600" />
              Export Settings
            </CardTitle>
            <CardDescription>Configure your export preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Export Format</Label>
              <Select value={exportFormat} onValueChange={(value: "csv" | "pdf") => setExportFormat(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4" />
                      CSV (Spreadsheet)
                    </div>
                  </SelectItem>
                  <SelectItem value="pdf">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      PDF (Report)
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Date Range</Label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="1month">Last Month</SelectItem>
                  <SelectItem value="3months">Last 3 Months</SelectItem>
                  <SelectItem value="6months">Last 6 Months</SelectItem>
                  <SelectItem value="1year">Last Year</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {dateRange === "custom" && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label>Category Filter</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={handleExport}
              disabled={isExporting || filteredExpenses.length === 0}
              className="w-full bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700"
            >
              {isExporting ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Exporting...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  Export {exportFormat.toUpperCase()}
                </div>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-emerald-600" />
              Export Preview
            </CardTitle>
            <CardDescription>Preview of data to be exported</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{filteredExpenses.length}</div>
                  <div className="text-sm text-muted-foreground">Expenses</div>
                </div>
                <div className="text-center p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg">
                  <div className="text-2xl font-bold text-emerald-600">${totalAmount.toFixed(2)}</div>
                  <div className="text-sm text-muted-foreground">Total Amount</div>
                </div>
              </div>

              {filteredExpenses.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium">Recent Entries Preview:</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {filteredExpenses.slice(0, 5).map((expense) => (
                      <div
                        key={expense.id}
                        className="flex justify-between items-center p-2 bg-muted/50 rounded text-sm"
                      >
                        <div>
                          <div className="font-medium">{expense.description}</div>
                          <div className="text-muted-foreground">
                            {expense.category} • {expense.date}
                          </div>
                        </div>
                        <div className="font-bold">${expense.amount.toFixed(2)}</div>
                      </div>
                    ))}
                    {filteredExpenses.length > 5 && (
                      <div className="text-center text-muted-foreground text-sm">
                        ... and {filteredExpenses.length - 5} more
                      </div>
                    )}
                  </div>
                </div>
              )}

              {filteredExpenses.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No expenses match your filter criteria</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
