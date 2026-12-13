import { NextResponse } from "next/server"
import { randomUUID } from "crypto"
import { getDb } from "@/lib/mongodb"
import { getSessionUser, jsonError, serverError } from "@/lib/server-auth"
import { parseExpense } from "@/lib/validation"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) return jsonError("Authentication required", 401)

    const db = await getDb()
    // Newest first, so "Recent expenses" really shows the most recent ones.
    const expenses = await db
      .collection("expenses")
      .find({ userId: user.id }, { projection: { _id: 0 } })
      .sort({ date: -1, createdAt: -1 })
      .toArray()
    return NextResponse.json(expenses)
  } catch (e) {
    return serverError(e)
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser()
    if (!user) return jsonError("Authentication required", 401)

    const parsed = parseExpense(await req.json().catch(() => null))
    if (!parsed.ok) return jsonError(parsed.error, 400)

    const expense = {
      id: randomUUID(),
      userId: user.id,
      ...parsed.value,
      date: parsed.value.date || new Date().toISOString().split("T")[0],
      createdAt: new Date().toISOString(),
    }

    const db = await getDb()
    await db.collection("expenses").insertOne({ ...expense })
    return NextResponse.json(expense)
  } catch (e) {
    return serverError(e)
  }
}
