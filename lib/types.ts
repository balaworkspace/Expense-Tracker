export interface Expense {
  id: string
  description: string
  amount: number
  category: string
  date: string
  tags?: string[]
  notes?: string
  createdAt: string
}

export interface Budget {
  id: string
  category: string
  amount: number
  period: "monthly" | "yearly" | string
  createdAt?: string
  updatedAt?: string
}

/** Newest date first, then newest created first. */
export function sortExpenses(list: Expense[]): Expense[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || "").localeCompare(a.createdAt || ""))
}
