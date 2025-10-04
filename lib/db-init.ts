import { prisma } from "./prisma"

export async function initializeDatabase() {
  try {
    // Check if database is accessible
    await prisma.$connect()
    console.log("Database connected successfully")
  } catch (error) {
    console.error("Database connection failed:", error)
    throw error
  }
}
