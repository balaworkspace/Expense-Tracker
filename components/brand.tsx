import { Wallet } from "lucide-react"
import { cn } from "@/lib/utils"

export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex size-9 items-center justify-center rounded-xl text-white shadow-[0_8px_18px_-6px_rgb(124_58_237/0.7),inset_0_1px_0_rgb(255_255_255/0.3)]",
        className,
      )}
      style={{ backgroundImage: "var(--grad-brand)" }}
    >
      <Wallet className="size-[18px]" aria-hidden />
    </div>
  )
}
