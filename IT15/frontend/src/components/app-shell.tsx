import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Coffee,
  BarChart3,
  Wallet,
  FileText,
  Users,
  ShieldAlert,
  Settings as SettingsIcon,
  ChevronDown,
  Sun,
  Moon,
  Search,
  Bell,
  LogOut,
  Truck,
  BookOpen,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/lib/theme";
import { signIn, signOut, useSession } from "@/lib/auth-store";
import { useApi } from "@/lib/api";
import type { BranchDto } from "@/lib/api-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}
interface NavGroup {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  to?: string;
  items?: NavItem[];
}

import { ROLE_MODULES, type ModuleKey } from "@/lib/rbac";
import type { Role } from "@/lib/auth-store";

const NAV: (NavGroup & { key: ModuleKey })[] = [
  { key: "Dashboard", label: "Dashboard", icon: LayoutDashboard, to: "/dashboard" },
  {
    key: "Subscription",
    label: "Subscription",
    icon: Wallet,
    items: [
      { label: "Status & Billing", to: "/subscription/status", icon: Wallet },
    ],
  },
  {
    key: "POS",
    label: "POS",
    icon: ShoppingCart,
    items: [
      { label: "Order Screen", to: "/pos/order", icon: ShoppingCart },
      { label: "Order History", to: "/pos/history", icon: FileText },
    ],
  },
  {
    key: "Inventory",
    label: "Inventory",
    icon: Package,
    items: [
      { label: "Inventory Dashboard", to: "/inventory", icon: Package },
      { label: "Stock In", to: "/inventory/stock-in", icon: Package },
      { label: "Stock Out", to: "/inventory/stock-out", icon: Package },
      { label: "Suppliers", to: "/inventory/suppliers", icon: Truck },
      { label: "Supplier Orders", to: "/inventory/supplier-orders", icon: Truck },
    ],
  },
  {
    key: "Products",
    label: "Products",
    icon: Coffee,
    items: [
      { label: "Product List", to: "/products", icon: Coffee },
      { label: "Recipes", to: "/products/recipes", icon: BookOpen },
      { label: "Recipe Mapping", to: "/products/recipe-mapping", icon: BookOpen },
    ],
  },
  {
    key: "Analytics",
    label: "Analytics",
    icon: BarChart3,
    items: [
      { label: "Sales Analytics", to: "/analytics/sales", icon: BarChart3 },
      { label: "AI Predictions", to: "/analytics/predictions", icon: BarChart3 },
    ],
  },
  {
    key: "Finance",
    label: "Finance",
    icon: Wallet,
    items: [
      { label: "Dashboard", to: "/finance/dashboard", icon: BarChart3 },
      { label: "Transactions", to: "/finance/transactions", icon: Wallet },
      { label: "Expenses", to: "/finance/expenses", icon: Wallet },
    ],
  },
  {
    key: "Reports",
    label: "Reports",
    icon: FileText,
    items: [
      { label: "Report Generator", to: "/reports", icon: FileText },
      { label: "Branch Report", to: "/reports/branches", icon: BarChart3 },
    ],
  },
  {
    key: "Administration",
    label: "Administration",
    icon: Users,
    items: [
      { label: "Employee Accounts", to: "/admin/employees", icon: Users },
      { label: "Accountant Account", to: "/admin/accountant", icon: Users },
      { label: "Branch Management", to: "/admin/branches", icon: Users },
    ],
  },
  {
    key: "Security",
    label: "Security",
    icon: ShieldAlert,
    items: [{ label: "Audit Log", to: "/audit", icon: ShieldAlert }],
  },
  { key: "Settings", label: "Settings", icon: SettingsIcon, to: "/settings" },
];

function navForRole(role: Role) {
  const allowed = new Set(ROLE_MODULES[role]);
  const nav = NAV.filter((g) => allowed.has(g.key));
  
  // Filter out specific items based on role
  return nav.map((group) => {
    // Filter out Recipe Mapping for Owner role
    if (role === "Owner" && group.key === "Products" && group.items) {
      return {
        ...group,
        items: group.items.filter((item) => item.to !== "/products/recipe-mapping"),
      };
    }
    
    // Filter out AI Predictions for Manager and Cashier roles
    if ((role === "Manager" || role === "Cashier") && group.key === "Analytics" && group.items) {
      return {
        ...group,
        items: group.items.filter((item) => item.to !== "/analytics/predictions"),
      };
    }
    
    return group;
  });
}

function SidebarLogo() {
  return (
    <Link
      to="/dashboard"
      className="flex items-center gap-2 px-4 py-5 text-sidebar-foreground"
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold text-gold-foreground">
        <Coffee className="h-5 w-5" />
      </div>
      <span className="font-display text-xl font-semibold tracking-tight">Brewlytics</span>
    </Link>
  );
}

function BranchSwitcher() {
  const { user } = useSession();
  const { data: allBranches } = useApi<BranchDto[]>("/branches");
  if (!user) return null;

  // Filter branches for the user's cafe
  const branches = (allBranches ?? []).filter((b) =>
    user.cafeId ? b.cafeId === user.cafeId : true,
  );

  function handleSwitch(b: BranchDto) {
    if (!user) return;
    signIn({ ...user, branchId: b.branchId, branchName: b.name });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm hover:bg-accent">
          <span className="font-medium truncate max-w-[120px] sm:max-w-none">{user.cafeName || "Cafe"}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="text-xs uppercase text-muted-foreground">
          Select Branch
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {branches.length === 0 && (
          <DropdownMenuItem disabled>No branches</DropdownMenuItem>
        )}
        {branches.map((b) => (
          <DropdownMenuItem
            key={b.branchId}
            onClick={() => handleSwitch(b)}
            className={cn(b.branchId === user.branchId && "font-medium text-primary")}
          >
            {b.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SidebarItem({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      to={item.to}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
      )}
    >
      <item.icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SidebarGroup({ group, pathname }: { group: NavGroup; pathname: string }) {
  const isActiveTop = group.to === pathname;
  const containsActive = group.items?.some((i) => pathname.startsWith(i.to)) ?? false;
  const [open, setOpen] = useState(containsActive);

  useEffect(() => {
    if (containsActive) setOpen(true);
  }, [containsActive]);

  if (group.to) {
    return (
      <SidebarItem
        item={{ label: group.label, to: group.to, icon: group.icon }}
        active={isActiveTop}
      />
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          containsActive
            ? "text-sidebar-accent-foreground"
            : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
        )}
      >
        <group.icon className="h-4 w-4 shrink-0" />
        <span className="flex-1 text-left">{group.label}</span>
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", open ? "rotate-180" : "")}
        />
      </button>
      {open && group.items && (
        <div className="mt-1 ml-6 flex flex-col gap-0.5 border-l border-sidebar-border pl-3">
          {group.items.map((it) => {
            // Exact match for the current item, or starts with for child routes
            // Special case: /products and /reports should only match exactly, not their child routes
            const isExactMatch = pathname === it.to;
            const isChildMatch = pathname.startsWith(it.to + "/") && 
                                 it.to !== "/products" && 
                                 it.to !== "/reports" &&
                                 it.to !== "/products/recipes" &&
                                 it.to !== "/products/recipe-mapping";
            const isActive = isExactMatch || isChildMatch;
            
            return (
              <Link
                key={it.to}
                to={it.to}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/40 hover:text-sidebar-accent-foreground",
                )}
              >
                {it.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { mode, toggle } = useTheme();
  const { user } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Fetch subscription status to check plan
  const { data: subscription } = useApi<any>(user?.cafeId ? `/subscriptions/cafe/${user.cafeId}` : null);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);
  
  // Filter navigation based on subscription plan
  const filteredNav = user ? navForRole(user.role).map((group) => {
    // Hide AI Predictions for Starter plan users
    if (subscription?.planName === "Starter" && group.key === "Analytics" && group.items) {
      return {
        ...group,
        items: group.items.filter((item) => item.to !== "/analytics/predictions"),
      };
    }
    return group;
  }) : [];

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <SidebarLogo />
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {filteredNav.map((g) => (
            <SidebarGroup key={g.label} group={g} pathname={location.pathname} />
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-gold-foreground text-sm font-semibold">
              {user?.name.charAt(0) ?? "?"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="truncate text-sm font-medium">{user?.name}</div>
              <div className="truncate text-xs text-sidebar-foreground/60 capitalize">
                {user?.role} · {user?.branchName}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-64 p-0 bg-sidebar text-sidebar-foreground">
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation Menu</SheetTitle>
          </SheetHeader>
          <div className="flex h-full flex-col">
            <SidebarLogo />
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
              {filteredNav.map((g) => (
                <SidebarGroup key={g.label} group={g} pathname={location.pathname} />
              ))}
            </nav>
            <div className="border-t border-sidebar-border p-3">
              <div className="flex items-center gap-3 rounded-lg px-2 py-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-gold-foreground text-sm font-semibold">
                  {user?.name.charAt(0) ?? "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate text-sm font-medium">{user?.name}</div>
                  <div className="truncate text-xs text-sidebar-foreground/60 capitalize">
                    {user?.role} · {user?.branchName}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur lg:px-8">
          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <BranchSwitcher />
          
          {/* Desktop Search */}
          <div className="relative hidden flex-1 max-w-md md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search orders, products, customers..." className="pl-9" />
          </div>
          
          <div className="flex-1 md:hidden" />
          
          {/* Mobile Search Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </Button>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={toggle}
            aria-label="Toggle theme"
          >
            {mode === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" aria-label="Notifications">
            <Bell className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-full border bg-card px-2 py-1 hover:bg-accent">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[var(--gold)] to-[var(--primary)] text-xs font-semibold text-primary-foreground">
                  {user?.name.charAt(0) ?? "?"}
                </div>
                <span className="hidden text-sm font-medium md:inline">{user?.name}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="text-sm font-medium">{user?.name}</div>
                <div className="text-xs text-muted-foreground capitalize">
                  {user?.role} · {user?.branchName}
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/settings">
                  <SettingsIcon className="mr-2 h-4 w-4" /> Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={signOut} className="text-destructive">
                <LogOut className="mr-2 h-4 w-4" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
