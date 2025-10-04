export type Role = "ADMIN" | "MANAGER" | "EMPLOYEE"

export type Permission =
  | "view_dashboard"
  | "view_expenses"
  | "create_expense"
  | "edit_own_expense"
  | "delete_own_expense"
  | "view_all_expenses"
  | "edit_any_expense"
  | "delete_any_expense"
  | "view_approvals"
  | "approve_expense"
  | "reject_expense"
  | "view_clients"
  | "create_client"
  | "edit_client"
  | "delete_client"
  | "view_analytics"
  | "export_analytics"
  | "view_users"
  | "create_user"
  | "edit_user"
  | "delete_user"
  | "view_settings"
  | "edit_settings"
  | "view_approval_rules"
  | "create_approval_rule"
  | "edit_approval_rule"
  | "delete_approval_rule"
  | "view_audit_logs"
  | "export_audit_logs"
  | "view_database"
  | "export_database"
  | "clear_database_tables"

const rolePermissions: Record<Role, Permission[]> = {
  ADMIN: [
    "view_dashboard",
    "view_expenses",
    "create_expense",
    "edit_own_expense",
    "delete_own_expense",
    "view_all_expenses",
    "edit_any_expense",
    "delete_any_expense",
    "view_approvals",
    "approve_expense",
    "reject_expense",
    "view_clients",
    "create_client",
    "edit_client",
    "delete_client",
    "view_analytics",
    "export_analytics",
    "view_users",
    "create_user",
    "edit_user",
    "delete_user",
    "view_settings",
    "edit_settings",
    "view_approval_rules",
    "create_approval_rule",
    "edit_approval_rule",
    "delete_approval_rule",
    "view_audit_logs",
    "export_audit_logs",
    "view_database",
    "export_database",
    "clear_database_tables",
  ],
  MANAGER: [
    "view_dashboard",
    "view_expenses",
    "create_expense",
    "edit_own_expense",
    "delete_own_expense",
    "view_all_expenses",
    "view_approvals",
    "approve_expense",
    "reject_expense",
    "view_clients",
    "create_client",
    "edit_client",
    "delete_client",
    "view_analytics",
    "export_analytics",
    "view_audit_logs",
  ],
  EMPLOYEE: ["view_dashboard", "view_expenses", "create_expense", "edit_own_expense", "delete_own_expense"],
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role]?.includes(permission) ?? false
}

export function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  return permissions.some((permission) => hasPermission(role, permission))
}

export function hasAllPermissions(role: Role, permissions: Permission[]): boolean {
  return permissions.every((permission) => hasPermission(role, permission))
}

export function getRolePermissions(role: Role): Permission[] {
  return rolePermissions[role] ?? []
}

export function getRoleColor(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "bg-chart-1 text-white"
    case "MANAGER":
      return "bg-chart-2 text-white"
    case "EMPLOYEE":
      return "bg-chart-3 text-white"
    default:
      return "bg-muted text-muted-foreground"
  }
}

export function getRoleDescription(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "Full system access - manage users, settings, and all features"
    case "MANAGER":
      return "Approve expenses, manage clients, view analytics and team data"
    case "EMPLOYEE":
      return "Submit and track personal expenses"
    default:
      return ""
  }
}

export function getPermissionDescription(permission: Permission): string {
  const descriptions: Record<Permission, string> = {
    view_dashboard: "View dashboard overview",
    view_expenses: "View own expenses",
    create_expense: "Create new expenses",
    edit_own_expense: "Edit own expenses",
    delete_own_expense: "Delete own expenses",
    view_all_expenses: "View all company expenses",
    edit_any_expense: "Edit any expense",
    delete_any_expense: "Delete any expense",
    view_approvals: "View pending approvals",
    approve_expense: "Approve expense requests",
    reject_expense: "Reject expense requests",
    view_clients: "View client list",
    create_client: "Create new clients",
    edit_client: "Edit client information",
    delete_client: "Delete clients",
    view_analytics: "View analytics and reports",
    export_analytics: "Export analytics data",
    view_users: "View user list",
    create_user: "Create new users",
    edit_user: "Edit user information",
    delete_user: "Delete users",
    view_settings: "View system settings",
    edit_settings: "Modify system settings",
    view_approval_rules: "View approval rules",
    create_approval_rule: "Create approval rules",
    edit_approval_rule: "Edit approval rules",
    delete_approval_rule: "Delete approval rules",
    view_audit_logs: "View audit logs",
    export_audit_logs: "Export audit logs",
    view_database: "View database tables",
    export_database: "Export database",
    clear_database_tables: "Clear database tables",
  }
  return descriptions[permission] || permission
}
