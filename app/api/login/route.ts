import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { getDb } from "@/lib/mongodb"
import { createSession, jsonError, serverError } from "@/lib/server-auth"
import { parseCredentials } from "@/lib/validation"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const parsed = parseCredentials(await req.json().catch(() => null), false)
    if (!parsed.ok) return jsonError(parsed.error, 400)

    const db = await getDb()
    const user = await db.collection("users").findOne({ username: parsed.value.username })
    const valid = user ? await bcrypt.compare(parsed.value.password, user.passwordHash) : false
    if (!user || !valid) return jsonError("Invalid credentials", 401)

    const res = NextResponse.json({ success: true, user: { id: user.id, username: user.username } })
    await createSession(res, { id: user.id, username: user.username })
    return res
  } catch (e) {
    return serverError(e)
  }
}
