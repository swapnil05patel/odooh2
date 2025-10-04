"use server"

import { requireRole } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function getClients() {
  const user = await requireRole(["ADMIN", "MANAGER"])

  const clients = await prisma.client.findMany({
    where: { companyId: user.companyId },
  })

  return clients
}

export async function createClient(data: {
  name: string
  email: string
  phone?: string
  company?: string
  address?: string
  status: "ACTIVE" | "INACTIVE" | "PROSPECT"
}) {
  const user = await requireRole(["ADMIN", "MANAGER"])

  const client = await prisma.client.create({
    data: {
      ...data,
      companyId: user.companyId,
    },
  })

  revalidatePath("/dashboard/clients")
  return { success: true, client }
}

export async function updateClient(
  id: string,
  data: {
    name?: string
    email?: string
    phone?: string
    company?: string
    address?: string
    status?: "ACTIVE" | "INACTIVE" | "PROSPECT"
  },
) {
  const user = await requireRole(["ADMIN", "MANAGER"])

  const client = await prisma.client.update({
    where: { id },
    data,
  })

  revalidatePath("/dashboard/clients")
  return { success: true, client }
}

export async function deleteClient(id: string) {
  const user = await requireRole(["ADMIN", "MANAGER"])

  await prisma.client.delete({
    where: { id },
  })

  revalidatePath("/dashboard/clients")
  return { success: true }
}
