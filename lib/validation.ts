export const CATEGORIES = [
  "Food & Dining",
  "Transportation",
  "Shopping",
  "Entertainment",
  "Bills & Utilities",
  "Healthcare",
  "Travel",
  "Education",
  "Other",
] as const

export const PERIODS = ["monthly", "yearly"] as const

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

function parseAmount(raw: unknown): number | null {
  const n = typeof raw === "number" ? raw : typeof raw === "string" && raw.trim() !== "" ? Number(raw) : NaN
  if (!Number.isFinite(n) || n <= 0 || n > 1e12) return null
  return Math.round(n * 100) / 100
}

function isValidDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

function parseTags(raw: unknown): string[] | null {
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw) || raw.length > 20) return null
  const tags = raw.map((t) => (typeof t === "string" ? t.trim().toLowerCase().slice(0, 30) : ""))
  if (tags.some((t) => !t)) return null
  return Array.from(new Set(tags))
}

export interface ExpenseInput {
  description: string
  amount: number
  category: string
  date: string
  tags: string[]
  notes: string
}

/** partial=true is for PUT: only validate fields that were sent. */
export function parseExpense(body: any, partial = false): Result<Partial<ExpenseInput>> {
  const out: Partial<ExpenseInput> = {}
  const b = body && typeof body === "object" ? body : {}

  if (b.description !== undefined || !partial) {
    const d = typeof b.description === "string" ? b.description.trim() : ""
    if (!d || d.length > 200) return { ok: false, error: "Description is required (max 200 characters)" }
    out.description = d
  }
  if (b.amount !== undefined || !partial) {
    const a = parseAmount(b.amount)
    if (a === null) return { ok: false, error: "Amount must be a number greater than 0" }
    out.amount = a
  }
  if (b.category !== undefined || !partial) {
    if (typeof b.category !== "string" || !(CATEGORIES as readonly string[]).includes(b.category)) {
      return { ok: false, error: "Please choose a valid category" }
    }
    out.category = b.category
  }
  if (b.date !== undefined && b.date !== "") {
    if (!isValidDate(b.date)) return { ok: false, error: "Date must be in YYYY-MM-DD format" }
    out.date = b.date
  }
  if (b.tags !== undefined || !partial) {
    const t = parseTags(b.tags)
    if (t === null) return { ok: false, error: "Tags must be a list of up to 20 short strings" }
    out.tags = t
  }
  if (b.notes !== undefined || !partial) {
    if (b.notes !== undefined && b.notes !== null && typeof b.notes !== "string") {
      return { ok: false, error: "Notes must be text" }
    }
    const n = (b.notes ?? "").trim()
    if (n.length > 1000) return { ok: false, error: "Notes are too long (max 1000 characters)" }
    out.notes = n
  }
  return { ok: true, value: out }
}

export function parseBudget(body: any): Result<{ category: string; amount: number; period: string }> {
  const b = body && typeof body === "object" ? body : {}
  if (typeof b.category !== "string" || !(CATEGORIES as readonly string[]).includes(b.category)) {
    return { ok: false, error: "Please choose a valid category" }
  }
  const amount = parseAmount(b.amount)
  if (amount === null) return { ok: false, error: "Budget amount must be a number greater than 0" }
  if (!(PERIODS as readonly string[]).includes(b.period)) {
    return { ok: false, error: "Period must be monthly or yearly" }
  }
  return { ok: true, value: { category: b.category, amount, period: b.period } }
}

export function parseCredentials(body: any, strict: boolean): Result<{ username: string; password: string }> {
  const b = body && typeof body === "object" ? body : {}
  const username = typeof b.username === "string" ? b.username.trim() : ""
  const password = typeof b.password === "string" ? b.password : ""
  if (!username || !password) return { ok: false, error: "Username and password required" }
  if (strict) {
    if (username.length < 3 || username.length > 30) return { ok: false, error: "Username must be 3-30 characters" }
    if (password.length < 6) return { ok: false, error: "Password must be at least 6 characters" }
  }
  return { ok: true, value: { username, password } }
}
