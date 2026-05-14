import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { TrendingUp, TrendingDown } from "lucide-react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  branch?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, branch, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {branch && (
          <span className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{branch}</span>
          </span>
        )}
        {actions}
      </div>
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  delta?: string;
  trend?: "up" | "down";
  icon?: LucideIcon;
  accent?: "primary" | "gold" | "success" | "warning";
}

export function KpiCard({
  label,
  value,
  delta,
  trend = "up",
  icon: Icon,
  accent = "primary",
}: KpiCardProps) {
  const accentBg = {
    primary: "bg-primary/10 text-primary",
    gold: "bg-gold/20 text-gold-foreground",
    success: "bg-success/15 text-success",
    warning: "bg-warning/20 text-warning-foreground",
  }[accent];

  return (
    <div className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)] transition-shadow hover:shadow-[var(--shadow-elevated)]">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="mt-2 font-display text-3xl font-semibold tracking-tight">
            {value}
          </div>
        </div>
        {Icon && (
          <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", accentBg)}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {delta && (
        <div
          className={cn(
            "mt-3 inline-flex items-center gap-1 text-xs font-medium",
            trend === "up" ? "text-success" : "text-destructive",
          )}
        >
          {trend === "up" ? (
            <TrendingUp className="h-3.5 w-3.5" />
          ) : (
            <TrendingDown className="h-3.5 w-3.5" />
          )}
          {delta}
        </div>
      )}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]",
        className,
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

export function StatusPill({
  status,
}: {
  status:
    | "Normal"
    | "Low"
    | "Critical"
    | "Active"
    | "Disabled"
    | "Inactive"
    | "Suspended"
    | "Pending"
    | "Paid"
    | "Failed";
}) {
  const styles: Record<string, string> = {
    Normal: "bg-success/15 text-success",
    Active: "bg-success/15 text-success",
    Paid: "bg-success/15 text-success",
    Low: "bg-warning/25 text-warning-foreground",
    Pending: "bg-warning/25 text-warning-foreground",
    Critical: "bg-destructive/15 text-destructive",
    Suspended: "bg-destructive/15 text-destructive",
    Failed: "bg-destructive/15 text-destructive",
    Disabled: "bg-muted text-muted-foreground",
    Inactive: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[status],
      )}
    >
      {status}
    </span>
  );
}
