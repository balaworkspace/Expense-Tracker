"use client"

import type React from "react"
import { useState } from "react"
import { ChartPie, Download, Eye, EyeOff, Loader2, Target, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { BrandMark } from "@/components/brand"
import { ThemeToggle } from "@/components/theme-toggle"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

type Mode = "login" | "register"

const FEATURES = [
  { icon: ChartPie, title: "See where it goes", text: "Spending by category, month and day." },
  { icon: Target, title: "Stay inside your limits", text: "Monthly and yearly budgets for each category." },
  { icon: Download, title: "Take it with you", text: "Export to a spreadsheet or a PDF report." },
]

export function LoginForm() {
  const [mode, setMode] = useState<Mode>("login")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const { login, register } = useAuth()
  const { toast } = useToast()

  const isRegister = mode === "register"

  const switchMode = (next: Mode) => {
    setMode(next)
    setError("")
    setPassword("")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (isRegister && password.length < 6) {
      setError("Password must be at least 6 characters.")
      return
    }

    setIsLoading(true)
    const result = isRegister ? await register(username, password) : await login(username, password)
    setIsLoading(false)

    if (result.ok) {
      toast({ title: isRegister ? "Account created" : "Welcome back", description: "You're signed in." })
    } else {
      setError(result.error || "Something went wrong. Please try again.")
    }
  }

  return (
    <main className="grid min-h-screen grid-rows-[auto_1fr] lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
      {/* Gradient panel: a short banner on phones, the left half of the screen on desktop */}
      <section className="aurora relative overflow-hidden text-white">
        <div className="ledger-lines absolute inset-0" aria-hidden />
        <div className="relative flex h-full flex-col justify-between gap-8 px-6 py-8 sm:px-10 lg:p-14">
          <div className="flex items-center gap-3">
            <BrandMark className="ring-1 ring-white/25" />
            <span className="text-base font-semibold tracking-tight">Expense Tracker</span>
          </div>

          <div className="max-w-lg">
            <h1 className="text-balance text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">
              Know where every rupee goes.
            </h1>
            <p className="mt-3 max-w-md text-sm text-white/80 sm:text-base lg:mt-5">
              Track spending, set budgets and see your month at a glance.
            </p>
          </div>

          <ul className="hidden max-w-md space-y-3 lg:block">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-md">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-sm text-white/75">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative flex items-start justify-center px-4 py-10 sm:items-center">
        <div className="absolute right-4 top-4">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-[420px]">
          <div className="mb-6 pr-10">
            <h2 className="text-2xl font-semibold tracking-tight">{isRegister ? "Create your account" : "Welcome back"}</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isRegister ? "Pick a username and password to start tracking." : "Sign in to see your spending."}
            </p>
          </div>

          <div className="surface p-6 sm:p-7">
            <div role="tablist" aria-label="Account" className="mb-6 grid grid-cols-2 rounded-full bg-muted p-1 text-sm">
              {(["login", "register"] as Mode[]).map((m) => (
                <button
                  key={m}
                  role="tab"
                  type="button"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={cn(
                    "rounded-full py-2 font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    mode === m
                      ? "bg-[image:var(--grad-primary)] text-white shadow-[0_6px_16px_-6px_rgb(91_75_245/0.7)]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m === "login" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="login-username">Username</Label>
                <Input
                  id="login-username"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {isRegister && <p className="text-xs text-muted-foreground">At least 6 characters.</p>}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                >
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" className="h-11 w-full" disabled={isLoading || !username || !password}>
                {isLoading && <Loader2 className="animate-spin" />}
                {isRegister ? "Create account" : "Sign in"}
              </Button>
            </form>
          </div>
        </div>
      </section>
    </main>
  )
}
