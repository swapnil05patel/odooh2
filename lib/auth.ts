import { compare, hash } from "bcryptjs"
import { SignJWT, jwtVerify } from "jose"
import { cookies } from "next/headers"
import { prisma } from "./prisma"
import type { User } from "@prisma/client"
import { hasPermission, type Permission, type Role } from "./permissions"
import { AuthenticationError, AuthorizationError } from "./error-handler"

const secret = new TextEncoder().encode(process.env.JWT_SECRET || "your-secret-key-change-in-production")

export async function hashPassword(password: string): Promise<string> {
  return hash(password, 12)
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return compare(password, hashedPassword)
}

export async function createToken(userId: string): Promise<string> {
  return new SignJWT({ userId }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(secret)
}

export async function verifyToken(token: string): Promise<{ userId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, secret)
    return { userId: payload.userId as string }
  } catch {
    return null
  }
}

export async function getSession(): Promise<User | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get("auth-token")

  if (!token) return null

  const payload = await verifyToken(token.value)
  if (!payload) return null

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: { company: true },
  })

  return user
}

export async function requireAuth() {
  const user = await getSession()
  if (!user) {
    throw new AuthenticationError()
  }
  return user
}

export async function requireRole(allowedRoles: string[]) {
  const user = await requireAuth()
  if (!allowedRoles.includes(user.role)) {
    throw new AuthorizationError()
  }
  return user
}

export async function requirePermission(permission: Permission) {
  const user = await requireAuth()
  if (!hasPermission(user.role as Role, permission)) {
    throw new AuthorizationError("Insufficient permissions")
  }
  return user
}

export async function requireOwnership(userId: string, resourceUserId: string) {
  const user = await requireAuth()
  // Admins can access any resource
  if (user.role === "ADMIN") {
    return user
  }
  // Otherwise, must be the owner
  if (user.id !== resourceUserId) {
    throw new AuthorizationError("Not the resource owner")
  }
  return user
}
