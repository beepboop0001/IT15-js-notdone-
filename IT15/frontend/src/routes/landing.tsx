import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Coffee,
  BarChart3,
  Boxes,
  Sparkles,
  Building2,
  ShieldCheck,
  Check,
  ArrowRight,
} from "lucide-react";

export const Route = createFileRoute("/landing")({
  head: () => ({
    meta: [
      { title: "Brewlytics — The Cafe Operating System" },
      {
        name: "description",
        content:
          "Brewlytics is the all-in-one platform for cafes: POS, inventory, finance, multi-branch analytics, and AI sales predictions.",
      },
      { property: "og:title", content: "Brewlytics — The Cafe Operating System" },
      {
        property: "og:description",
        content:
          "Run every branch from one beautiful dashboard. POS, inventory, finance, analytics, and AI predictions.",
      },
    ],
  }),
  component: LandingPage,
});

const features = [
  {
    icon: Coffee,
    title: "Modern POS",
    desc: "Fast, touch-friendly point-of-sale with offline resilience and instant receipts.",
  },
  {
    icon: Boxes,
    title: "Smart Inventory",
    desc: "Real-time stock levels, supplier orders, and recipe-based deduction across branches.",
  },
  {
    icon: BarChart3,
    title: "Live Analytics",
    desc: "Sales trends, top products, and branch performance in one elegant dashboard.",
  },
  {
    icon: Sparkles,
    title: "AI Predictions",
    desc: "Forecast revenue, demand, and waste with built-in machine learning models.",
  },
  {
    icon: Building2,
    title: "Multi-Branch Ready",
    desc: "Manage one cafe or a hundred. Roles, permissions, and reports scale with you.",
  },
  {
    icon: ShieldCheck,
    title: "Enterprise Security",
    desc: "Audit logs, role-based access, and SOC-grade infrastructure out of the box.",
  },
];

const plans = [
  {
    name: "Starter",
    price: "₱499.00",
    tagline: "For single-location cafes",
    features: ["1 branch", "POS + Inventory", "Daily reports", "Email support"],
    highlighted: false,
  },
  {
    name: "Professional",
    price: "₱799.00",
    tagline: "For growing cafe brands",
    features: [
      "Up to 5 branches",
      "Advanced analytics",
      "AI sales predictions",
      "Priority support",
    ],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "₱1299.00",
    tagline: "For chains & franchises",
    features: [
      "Unlimited branches",
      "Custom integrations",
      "Dedicated success manager",
      "SLA & SSO",
    ],
    highlighted: false,
  },
];

const faqs = [
  {
    q: "Do I need technical skills to set up Brewlytics?",
    a: "No. Onboarding takes minutes — import your menu, add your staff, and you're ready to take orders.",
  },
  {
    q: "Can I run multiple branches from one account?",
    a: "Yes. Growth and Enterprise plans support multi-branch with consolidated analytics and per-branch roles.",
  },
  {
    q: "How do AI sales predictions work?",
    a: "Brewlytics learns from your historical sales, seasonality, and branch trends to forecast revenue and demand.",
  },
  {
    q: "Is my data safe?",
    a: "Absolutely. We use encrypted storage, role-based access control, and full audit logging for every change.",
  },
];

function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/landing" className="flex items-center gap-2">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl text-primary-foreground"
              style={{ background: "var(--gradient-coffee)" }}
            >
              <Coffee className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-semibold tracking-tight">
              Brewlytics
            </span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
            <a href="#faq" className="hover:text-foreground">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-accent sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Get started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(60% 50% at 50% 0%, var(--color-gold) 0%, transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-6 py-24 text-center md:py-32">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-gold-foreground" />
            New: AI-powered sales predictions
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
            The operating system <br className="hidden md:block" />
            for modern cafes.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Brewlytics unifies POS, inventory, finance, and analytics so you can
            run every branch from one beautiful dashboard.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-[var(--shadow-elevated)] transition hover:opacity-90"
            >
              Get started <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-medium text-foreground transition hover:bg-accent"
            >
              Explore features
            </a>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Built for cafes of every size
          </p>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-4xl font-semibold tracking-tight">
            Everything your cafe needs.
          </h2>
          <p className="mt-3 text-muted-foreground">
            From the first espresso to month-end reports — one platform, zero
            friction.
          </p>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="group rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] transition hover:shadow-[var(--shadow-elevated)]"
            >
              <div
                className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gold/20 text-gold-foreground transition group-hover:bg-gold/30"
              >
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-border/60 bg-secondary/30">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-4xl font-semibold tracking-tight">
              Simple, transparent pricing.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Pick a plan that fits your cafe today. Upgrade anytime.
            </p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={
                  plan.highlighted
                    ? "relative rounded-2xl border-2 border-primary bg-card p-8 shadow-[var(--shadow-elevated)]"
                    : "rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-soft)]"
                }
              >
                {plan.highlighted && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                    Most popular
                  </span>
                )}
                <h3 className="font-display text-xl font-semibold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-semibold">
                    {plan.price}
                  </span>
                  {plan.price !== "Custom" && (
                    <span className="text-sm text-muted-foreground">/month</span>
                  )}
                </div>
                <ul className="mt-6 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={
                    plan.highlighted
                      ? "mt-8 inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
                      : "mt-8 inline-flex w-full items-center justify-center rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-accent"
                  }
                >
                  {plan.price === "Custom" ? "Contact sales" : "Get started"}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-6 py-24">
        <div className="text-center">
          <h2 className="font-display text-4xl font-semibold tracking-tight">
            Frequently asked questions.
          </h2>
          <p className="mt-3 text-muted-foreground">
            Everything you need to know before you brew.
          </p>
        </div>
        <div className="mt-12 space-y-4">
          {faqs.map((faq) => (
            <details
              key={faq.q}
              className="group rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition open:shadow-[var(--shadow-elevated)]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {faq.q}
                <span className="text-muted-foreground transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-muted-foreground">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div
          className="overflow-hidden rounded-3xl px-8 py-16 text-center text-primary-foreground shadow-[var(--shadow-elevated)]"
          style={{ background: "var(--gradient-coffee)" }}
        >
          <h2 className="font-display text-4xl font-semibold tracking-tight">
            Ready to brew smarter?
          </h2>
          <p className="mx-auto mt-3 max-w-xl opacity-90">
            Join cafes around the world running their business on Brewlytics.
          </p>
          <Link
            to="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gold px-6 py-3 text-sm font-medium text-gold-foreground transition hover:opacity-90"
          >
            Get started <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Coffee className="h-4 w-4" />
            <span>© {new Date().getFullYear()} Brewlytics. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#pricing" className="hover:text-foreground">Pricing</a>
            <Link to="/login" className="hover:text-foreground">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
