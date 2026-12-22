import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { getDb } from "@/lib/mongodb"
import { getSessionUser, jsonError, serverError } from "@/lib/server-auth"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const session = await getSessionUser()
    if (!session) return jsonError("Authentication required", 401)

    const body = await req.json().catch(() => null)
    const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : ""
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : ""

    if (!currentPassword || !newPassword) return jsonError("Current and new password are required", 400)
    if (newPassword.length < 6) return jsonError("New password must be at least 6 characters", 400)
    if (newPassword === currentPassword) return jsonError("New password must be different from the current one", 400)

    const db = await getDb()
    const user = await db.collection("users").findOne({ id: session.id })
    if (!user) return jsonError("Account not found", 404)

    const valid = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!valid) return jsonError("Current password is incorrect", 400)

    await db
      .collection("users")
      .updateOne(
        { id: session.id },
        { $set: { passwordHash: await bcrypt.hash(newPassword, 10), passwordChangedAt: new Date().toISOString() } },
      )

    return NextResponse.json({ success: true })
  } catch (e) {
    return serverError(e)
  }
}
