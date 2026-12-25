import {
  Car,
  Clapperboard,
  GraduationCap,
  HeartPulse,
  Package,
  Plane,
  ReceiptText,
  ShoppingBag,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react"

const ICONS: Record<string, LucideIcon> = {
  "Food & Dining": UtensilsCrossed,
  Transportation: Car,
  Shopping: ShoppingBag,
  Entertainment: Clapperboard,
  "Bills & Utilities": ReceiptText,
  Healthcare: HeartPulse,
  Travel: Plane,
  Education: GraduationCap,
  Other: Package,
}

export function categoryIcon(category: string): LucideIcon {
  return ICONS[category] ?? Package
}
