import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { randomUUID } from "crypto"
import { getDb } from "@/lib/mongodb"
import { createSession, jsonError, serverError } from "@/lib/server-auth"
import { parseCredentials } from "@/lib/validation"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  try {
    const parsed = parseCredentials(await req.json().catch(() => null), true)
    if (!parsed.ok) return jsonError(parsed.error, 400)

    const db = await getDb()
    const user = {
      id: randomUUID(),
      username: parsed.value.username,
      passwordHash: await bcrypt.hash(parsed.value.password, 10),
      createdAt: new Date().toISOString(),
    }

    try {
      await db.collection("users").insertOne({ ...user })
    } catch (e: any) {
      if (e?.code === 11000) return jsonError("Username already exists", 400)
      throw e
    }

    const res = NextResponse.json({ success: true, user: { id: user.id, username: user.username } })
    await createSession(res, { id: user.id, username: user.username })
    return res
  } catch (e) {
    return serverError(e)
  }
}
