import { CATEGORIES } from "@/lib/validation"

export { CATEGORIES }

// One calm, distinguishable colour per category (used as small dots and in charts).
export const CATEGORY_COLORS: Record<string, string> = {
  "Food & Dining": "#f59e0b",
  Transportation: "#0ea5e9",
  Shopping: "#8b5cf6",
  Entertainment: "#ec4899",
  "Bills & Utilities": "#ef4444",
  Healthcare: "#10b981",
  Travel: "#14b8a6",
  Education: "#6366f1",
  Other: "#94a3b8",
}

export function categoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? CATEGORY_COLORS.Other
}
