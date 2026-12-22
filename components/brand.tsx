import { Wallet } from "lucide-react"
import { cn } from "@/lib/utils"

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn("flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground", className)}>
      <Wallet className="size-[18px]" aria-hidden />
    </div>
  )
}
