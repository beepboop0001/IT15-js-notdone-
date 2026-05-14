// Centralized RBAC config — single source of truth for sidebar groups
// and per-route access. Easy to extend with new roles.
import type { Role } from "./auth-store";

// Sidebar group keys (must match group labels used in app-shell NAV)
export type ModuleKey =
  | "Dashboard"
  | "POS"
  | "Inventory"
  | "Products"
  | "Analytics"
  | "Finance"
  | "Reports"
  | "Administration"
  | "Security"
  | "Settings"
  | "Subscription";

// Which sidebar groups each role can see.
export const ROLE_MODULES: Record<Role, ModuleKey[]> = {
  platform: [
    "Dashboard",
    "POS",
    "Inventory",
    "Products",
    "Analytics",
    "Finance",
    "Reports",
    "Administration",
    "Security",
    "Settings",
  ],
  SuperAdmin: [
    "Dashboard",
    "POS",
    "Inventory",
    "Products",
    "Analytics",
    "Finance",
    "Administration",
    "Security",
    "Settings",
  ],
  Owner: [
    "Dashboard",
    "Subscription",
    "Products",
    "Analytics",
    "Finance",
    "Reports",
    "Administration",
    "Security",
    "Settings",
  ],
  Manager: ["Dashboard", "POS", "Inventory", "Products", "Analytics", "Finance", "Reports", "Security", "Settings"],
  Accountant: ["Dashboard", "Finance", "Analytics", "Reports", "Security", "Settings"],
  Cashier: ["Dashboard", "POS", "Products", "Security", "Settings"],
};

// Map a route pathname to a module key. Order matters: most specific first.
const ROUTE_MODULE_PREFIXES: Array<[string, ModuleKey]> = [
  ["/dashboard", "Dashboard"],
  ["/subscription", "Subscription"],
  ["/pos", "POS"],
  ["/inventory", "Inventory"],
  ["/products", "Products"],
  ["/analytics", "Analytics"],
  ["/finance", "Finance"],
  ["/reports", "Reports"],
  ["/admin", "Administration"],
  ["/audit", "Security"],
  ["/settings", "Settings"],
];

export function moduleForPath(pathname: string): ModuleKey | null {
  for (const [prefix, mod] of ROUTE_MODULE_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(prefix + "/")) return mod;
  }
  return null;
}

export function canAccessPath(role: Role, pathname: string): boolean {
  // Platform-only routes
  if (pathname.startsWith("/platform")) return role === "platform" || role === "SuperAdmin";
  const mod = moduleForPath(pathname);
  if (!mod) return true; // unknown / public-ish routes allowed
  return ROLE_MODULES[role].includes(mod);
}

export function canAccessModule(role: Role, mod: ModuleKey): boolean {
  return ROLE_MODULES[role].includes(mod);
}
