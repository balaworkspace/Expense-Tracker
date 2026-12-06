import { NextResponse } from "next/server"
import { getSessionUser, jsonError, serverError } from "@/lib/server-auth"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const user = await getSessionUser()
    if (!user) return jsonError("Authentication required", 401)
    return NextResponse.json({ user })
  } catch (e) {
    return serverError(e)
  }
}
