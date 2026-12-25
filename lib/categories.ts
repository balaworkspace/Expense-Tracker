import { CATEGORIES } from "@/lib/validation"

export { CATEGORIES }

// One vivid colour per category (icon chips, progress bars and charts).
export const CATEGORY_COLORS: Record<string, string> = {
  "Food & Dining": "#f59e0b",
  Transportation: "#0ea5e9",
  Shopping: "#a855f7",
  Entertainment: "#ec4899",
  "Bills & Utilities": "#f43f5e",
  Healthcare: "#10b981",
  Travel: "#14b8a6",
  Education: "#6366f1",
  Other: "#94a3b8",
}

export function categoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? CATEGORY_COLORS.Other
}
