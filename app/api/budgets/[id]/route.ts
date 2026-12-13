import { NextResponse } from "next/server"
import { getDb } from "@/lib/mongodb"
import { getSessionUser, jsonError, serverError } from "@/lib/server-auth"

export const dynamic = "force-dynamic"

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await getSessionUser()
    if (!user) return jsonError("Authentication required", 401)

    const db = await getDb()
    const result = await db.collection("budgets").deleteOne({ id: params.id, userId: user.id })
    if (result.deletedCount === 0) return jsonError("Budget not found", 404)
    return NextResponse.json({ success: true })
  } catch (e) {
    return serverError(e)
  }
}
