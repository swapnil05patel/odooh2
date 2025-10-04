import { Badge } from "@/components/ui/badge"
import { getRoleColor, type Role } from "@/lib/permissions"

interface RoleBadgeProps {
  role: Role
  size?: "sm" | "md" | "lg"
}

export function RoleBadge({ role, size = "md" }: RoleBadgeProps) {
  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-2.5 py-1",
    lg: "text-base px-3 py-1.5",
  }

  return <Badge className={`${getRoleColor(role)} ${sizeClasses[size]} font-medium`}>{role}</Badge>
}
