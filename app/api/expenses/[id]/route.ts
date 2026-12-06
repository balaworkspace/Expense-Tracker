import { NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { getSessionUser, jsonError, serverError } from "@/lib/server-auth"
import { parseExpense } from "@/lib/validation"

export const dynamic = "force-dynamic"

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getSessionUser()
    if (!user) return jsonError("Authentication required", 401)

    const parsed = parseExpense(await req.json().catch(() => null), true)
    if (!parsed.ok) return jsonError(parsed.error, 400)

    const db = await getDb()
    const updated = await db
      .collection("expenses")
      .findOneAndUpdate(
        { id: params.id, userId: user.id },
        { $set: { ...parsed.value, updatedAt: new Date().toISOString() } },
        { returnDocument: "after" },
      )
    if (!updated) return jsonError("Expense not found", 404)
    const { _id, ...expense } = updated
    return NextResponse.json(expense)
  } catch (e) {
    return serverError(e)
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getSessionUser()
    if (!user) return jsonError("Authentication required", 401)

    const db = await getDb()
    const result = await db.collection("expenses").deleteOne({ id: params.id, userId: user.id })
    if (result.deletedCount === 0) return jsonError("Expense not found", 404)
    return NextResponse.json({ success: true })
  } catch (e) {
    return serverError(e)
  }
}
