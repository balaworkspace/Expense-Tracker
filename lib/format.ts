// Shared formatting helpers: Indian rupees, Indian-style dates, and timezone-safe date handling.
// Expense dates are stored as plain "YYYY-MM-DD" strings (no time zone), so we never run them
// through `new Date("YYYY-MM-DD")` (which means UTC midnight) or `toISOString()` (which converts to UTC).

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const inrCompact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
})

/** 123456.5 -> "₹1,23,456.50" */
export function formatCurrency(amount: number): string {
  return inr.format(Number.isFinite(amount) ? amount : 0)
}

/** For chart axes: 125000 -> "₹1.3L" */
export function formatCompactCurrency(amount: number): string {
  return inrCompact.format(Number.isFinite(amount) ? amount : 0)
}

/** Local calendar date as "YYYY-MM-DD" (not UTC). */
export function toYmd(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

/** Today's date in the user's own time zone. */
export function todayYmd(): string {
  return toYmd(new Date())
}

/** "YYYY-MM-DD" -> Date at local midnight. */
export function parseYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

/** "2026-12-22" -> "22 Dec 2026" */
export function formatDate(ymd: string): string {
  if (!ymd) return ""
  return parseYmd(ymd).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
}

/** "2026-12" -> "Dec 2026" */
export function formatMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number)
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" })
}

/** First day of the month `monthsAgo` months back (0 = this month), as "YYYY-MM-DD". */
export function startOfMonthYmd(monthsAgo = 0): string {
  const now = new Date()
  return toYmd(new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1))
}

export function startOfYearYmd(): string {
  return toYmd(new Date(new Date().getFullYear(), 0, 1))
}

export function monthKey(ymd: string): string {
  return ymd.slice(0, 7)
}

/** Escape text before putting it into an HTML string (used by the PDF export). */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}
