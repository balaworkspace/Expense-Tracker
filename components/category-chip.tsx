import { categoryColor } from "@/lib/categories"
import { categoryIcon } from "@/lib/category-icons"
import { cn } from "@/lib/utils"

/** A rounded tile with the category's icon, tinted in the category colour. */
export function CategoryChip({ category, className }: { category: string; className?: string }) {
  const Icon = categoryIcon(category)
  const color = categoryColor(category)
  return (
    <span
      aria-hidden
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", className)}
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 22%, transparent)`,
      }}
    >
      <Icon className="size-[18px]" />
    </span>
  )
}
