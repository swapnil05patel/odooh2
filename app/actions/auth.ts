"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { hashPassword, verifyPassword, createToken } from "@/lib/auth"
import { handleError, validateRequired, validateEmail, ValidationError } from "@/lib/error-handler"
import { fallbackCountries } from "@/lib/countries"

async function fetchCountries() {
  // This is a placeholder for a real API call
  // In a real app, you'd fetch this from a service
  return fallbackCountries
}

export async function getCountriesData() {
  const userCount = await prisma.user.count()
  const isFirstUser = userCount === 0

  try {
    const countries = await fetchCountries()
    if (countries.length === 0) {
      return { countries: fallbackCountries, isFirstUser }
    }
    return { countries, isFirstUser }
  } catch (error) {
    console.error("Failed to fetch countries, using fallback data:", error)
    return { countries: fallbackCountries, isFirstUser }
  }
}
  export async function signUp(formData: FormData) {
  try {
    const name = formData.get("name") as string
    const email = formData.get("email") as string
    const password = formData.get("password") as string
    const companyName = formData.get("companyName") as string
    const country = formData.get("country") as string
    const currency = formData.get("currency") as string
    const requestedRole = formData.get("role") as string

    validateRequired(name, "Name")
    validateRequired(email, "Email")
    validateEmail(email)
    validateRequired(password, "Password")

    if (password.length < 8) {
      throw new ValidationError("Password must be at least 8 characters")
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      throw new ValidationError("User already exists")
    }

    // Check if this is the first user (will be admin)
    const userCount = await prisma.user.count()
    const isFirstUser = userCount === 0

    // Create company if first user
    let companyId: string

    if (isFirstUser) {
      validateRequired(companyName, "Company name")
      validateRequired(country, "Country")
      validateRequired(currency, "Currency")

      const company = await prisma.company.create({
        data: {
          name: companyName,
          country,
          currency,
        },
      })
      companyId = company.id
    } else {
      // For subsequent users, find existing company
      const company = await prisma.company.findFirst()
      if (!company) {
        throw new ValidationError("Company not found")
      }
      companyId = company.id
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    const userRole = isFirstUser ? "ADMIN" : requestedRole || "EMPLOYEE"

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: userRole as "ADMIN" | "MANAGER" | "EMPLOYEE",
        companyId,
      },
    })

    // Create audit log
    await prisma.auditLog.create({
      data: {
        action: "USER_CREATED",
        details: `User ${name} created with role ${user.role}`,
        userId: user.id,
      },
    })

    // Create token and set cookie
    const token = await createToken(user.id)
    const cookieStore = await cookies()
    cookieStore.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    redirect("/dashboard")
  } catch (error) {
    if (error instanceof Error && error.message === "NEXT_REDIRECT") {
      throw error
    }
    return handleError(error)
  }
}

export async function signIn(formData: FormData) {
  try {
    const email = formData.get("email") as string
    const password = formData.get("password") as string

    validateRequired(email, "Email")
    validateEmail(email)
    validateRequired(password, "Password")

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      throw new ValidationError("Invalid credentials")
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password)
    if (!isValidPassword) {
      throw new ValidationError("Invalid email or password")
    }

    // Create token
    const token = await createToken(user.id)

    // Set cookie
    const cookieStore = await cookies()
    cookieStore.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    redirect("/dashboard")
  } catch (error) {
    if (error instanceof Error && error.message === "NEXT_REDIRECT") {
      throw error
    }
    return handleError(error)
  }
}

export async function signOut() {
  const cookieStore = await cookies()
  cookieStore.delete("auth-token")
  redirect("/")
}


