import { prisma } from "./prisma"
import { hashPassword } from "./auth"

export async function seedDemoData() {
  // Check if demo data already exists
  const existingAdmin = await prisma.user.findUnique({
    where: { email: "admin@demo.com" },
  })

  if (existingAdmin) {
    return // Demo data already seeded
  }

  // Create demo company
  const company = await prisma.company.create({
    data: {
      name: "Demo Company Inc.",
      country: "United States",
      currency: "USD",
    },
  })

  // Create demo users with different roles
  const hashedPassword = await hashPassword("demo123")

  const admin = await prisma.user.create({
    data: {
      name: "Admin User",
      email: "admin@demo.com",
      password: hashedPassword,
      role: "ADMIN",
      companyId: company.id,
    },
  })

  const manager = await prisma.user.create({
    data: {
      name: "Manager User",
      email: "manager@demo.com",
      password: hashedPassword,
      role: "MANAGER",
      companyId: company.id,
    },
  })

  const employee = await prisma.user.create({
    data: {
      name: "Employee User",
      email: "employee@demo.com",
      password: hashedPassword,
      role: "EMPLOYEE",
      companyId: company.id,
      managerId: manager.id, // Assign manager to employee
    },
  })

  // Create some demo clients
  await prisma.client.createMany({
    data: [
      {
        name: "Acme Corporation",
        email: "contact@acme.com",
        phone: "+1-555-0100",
        address: "123 Business St, New York, NY 10001",
        companyId: company.id,
      },
      {
        name: "TechStart Inc",
        email: "hello@techstart.com",
        phone: "+1-555-0200",
        address: "456 Innovation Ave, San Francisco, CA 94102",
        companyId: company.id,
      },
    ],
  })

  // Create some demo expenses
  const clients = await prisma.client.findMany({ where: { companyId: company.id } })

  await prisma.expense.createMany({
    data: [
      {
        amount: 150.0,
        currency: "USD",
        convertedAmount: 150.0,
        category: "MEALS",
        description: "Client lunch meeting",
        date: new Date("2025-01-15"),
        status: "PENDING",
        userId: employee.id,
        companyId: company.id,
        clientId: clients[0]?.id,
      },
      {
        amount: 85.5,
        currency: "USD",
        convertedAmount: 85.5,
        category: "TRANSPORT",
        description: "Taxi to airport",
        date: new Date("2025-01-20"),
        status: "APPROVED",
        userId: employee.id,
        companyId: company.id,
      },
      {
        amount: 1200.0,
        currency: "USD",
        convertedAmount: 1200.0,
        category: "ACCOMMODATION",
        description: "Hotel for conference",
        date: new Date("2025-01-25"),
        status: "PENDING",
        userId: employee.id,
        companyId: company.id,
        clientId: clients[1]?.id,
      },
    ],
  })

  // Create approval rules
  await prisma.approvalRule.create({
    data: {
      name: "Standard Approval",
      minAmount: 0,
      maxAmount: 500,
      approverIds: [manager.id],
      companyId: company.id,
    },
  })

  await prisma.approvalRule.create({
    data: {
      name: "High Value Approval",
      minAmount: 500,
      maxAmount: 999999,
      approverIds: [manager.id, admin.id],
      companyId: company.id,
    },
  })

  console.log("[v0] Demo data seeded successfully")
}
