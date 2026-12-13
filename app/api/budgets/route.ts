import { NextResponse } from "next/server"
import { randomUUID } from "crypto"
import { getDb } from "@/lib/mongodb"
import { getSessionUser, jsonError, serverError } from "@/lib/server-auth"
import { parseBudget } from "@/lib/validation"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) return jsonError("Authentication required", 401)

    const db = await getDb()
    const budgets = await db
      .collection("budgets")
      .find({ userId: user.id }, { projection: { _id: 0 } })
      .sort({ category: 1 })
      .toArray()
    return NextResponse.json(budgets)
  } catch (e) {
    return serverError(e)
  }
}

// One budget per category per user: posting again for a category updates it.
export async function POST(req: Request) {
  try {
    const user = await getSessionUser()
    if (!user) return jsonError("Authentication required", 401)

    const parsed = parseBudget(await req.json().catch(() => null))
    if (!parsed.ok) return jsonError(parsed.error, 400)

    const now = new Date().toISOString()
    const db = await getDb()
    const budget = await db.collection("budgets").findOneAndUpdate(
      { userId: user.id, category: parsed.value.category },
      {
        $set: { amount: parsed.value.amount, period: parsed.value.period, updatedAt: now },
        $setOnInsert: { id: randomUUID(), userId: user.id, category: parsed.value.category, createdAt: now },
      },
      { upsert: true, returnDocument: "after" },
    )
    const { _id, ...result } = budget!
    return NextResponse.json(result)
  } catch (e) {
    return serverError(e)
  }
}
