import type React from "react"
import type { LucideIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

interface StatTileProps {
  label: string
  value: string
  hint?: React.ReactNode
  icon: LucideIcon
  /** Any CSS colour; tints the icon and the corner glow. */
  hue: string
  loading?: boolean
}

export function StatTile({ label, value, hint, icon: Icon, hue, loading }: StatTileProps) {
  return (
    <div
      className="surface relative overflow-hidden p-5"
      style={{ backgroundImage: `radial-gradient(150px 100px at 100% 0%, color-mix(in srgb, ${hue} 20%, transparent), transparent)` }}
    >
      <span
        className="flex size-9 items-center justify-center rounded-xl text-white shadow-sm"
        style={{ backgroundImage: `linear-gradient(135deg, ${hue}, color-mix(in srgb, ${hue} 62%, #1e1b4b))` }}
      >
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <p className="mt-4 text-sm text-muted-foreground">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-28" />
      ) : (
        <p className="mt-1 truncate text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      )}
      <div className="mt-1 min-h-4 text-xs text-muted-foreground">{loading ? <Skeleton className="h-3 w-20" /> : hint}</div>
    </div>
  )
}
