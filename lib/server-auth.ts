import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { SignJWT, jwtVerify } from "jose"

const COOKIE_NAME = "session"
const MAX_AGE_SECONDS = 24 * 60 * 60

export interface SessionUser {
  id: string
  username: string
}

function getSecret() {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters.")
  }
  return new TextEncoder().encode(secret)
}

/** Stateless session: a signed JWT in an httpOnly cookie (works on serverless, no session store needed). */
export async function createSession(res: NextResponse, user: SessionUser) {
  const token = await new SignJWT({ username: user.username })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret())

  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  })
}

export function clearSession(res: NextResponse) {
  res.cookies.set(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 })
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = cookies().get(COOKIE_NAME)?.value
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, getSecret())
    if (!payload.sub || typeof payload.username !== "string") return null
    return { id: payload.sub, username: payload.username }
  } catch {
    return null
  }
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

/** Turn unexpected errors (DB down, missing env vars) into a clean JSON 500 without leaking details. */
export function serverError(error: unknown) {
  console.error("API error:", error)
  const message = error instanceof Error ? error.message : ""
  const isConfig = message.includes("MONGODB_URI") || message.includes("AUTH_SECRET")
  return jsonError(isConfig ? message : "Something went wrong on the server.", 500)
}
