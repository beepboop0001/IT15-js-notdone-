// Auth store — uses the ASP.NET backend API for authentication.
import { useEffect, useState } from "react";
import { api } from "./api";
import type { LoginResponseDto, SubscriptionPlanDto } from "./api-types";

export type Role = "platform" | "SuperAdmin" | "Owner" | "Manager" | "Accountant" | "Cashier";
// Map legacy lowercase roles for compatibility
function normalizeRole(r: string): Role {
  const map: Record<string, Role> = {
    platform: "platform",
    superadmin: "SuperAdmin",
    owner: "Owner",
    manager: "Manager",
    accountant: "Accountant",
    cashier: "Cashier",
    // Legacy lowercase
    admin: "SuperAdmin",
  };
  return map[r.toLowerCase()] ?? (r as Role);
}

export interface SessionUser {
  userId: number;
  name: string;
  email: string;
  role: Role;
  cafeId: number | null;
  branchId: number | null;
  cafeName: string;
  branchName: string;
  mustChangePassword?: boolean;
}

const SESSION_KEY = "brewlytics.session";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function read(): SessionUser | null {
  if (typeof window === "undefined") return null;
  return safeParse<SessionUser | null>(localStorage.getItem(SESSION_KEY), null);
}

/**
 * Get the stored X-User-Id for API requests.
 */
export function getCurrentUserId(): number | null {
  const user = read();
  return user?.userId ?? null;
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

export interface RegisterInput {
  cafeName: string;
  ownerName: string;
  email: string;
  password: string;
  planId: number;
  businessAddress?: string;
  phone?: string;
}

/**
 * Register: calls POST /api/cafes/request which creates
 * Cafe + Owner user + Subscription in the backend.
 * The subscription is Pending until SuperAdmin approves.
 */
export async function registerCompany(
  input: RegisterInput,
): Promise<{ user: SessionUser }> {
  const result = await api.post<{ message: string; cafeId: number; subscriptionId: number }>(
    "/cafes/request",
    {
      cafeName: input.cafeName,
      ownerName: input.ownerName,
      contactEmail: input.email,
      contactPhone: input.phone ?? "",
      businessAddress: input.businessAddress ?? "—",
      planId: input.planId,
      username: input.email, // Use email as username
      password: input.password,
    },
  );

  // Build local session — note: user is inactive until SuperAdmin approves
  const sessionUser: SessionUser = {
    userId: 0, // We don't get userId back from request endpoint
    name: input.ownerName,
    email: input.email,
    role: "Owner",
    cafeId: result.cafeId,
    branchId: null,
    cafeName: input.cafeName,
    branchName: "",
  };

  // Don't sign in yet — account is pending approval
  // Just return the user info for the success message
  return { user: sessionUser };
}

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

/**
 * Login: calls POST /api/auth/login which validates credentials
 * and returns user info from the database.
 * @param username - Username or email
 * @param password - Password
 * @param role - Optional role to validate (for role-specific login sections)
 */
export async function loginUser(
  username: string,
  password: string,
  role?: string,
): Promise<SessionUser> {
  const resp = await api.post<LoginResponseDto>("/auth/login", {
    username,
    password,
    role, // Pass the selected role for validation
  });

  const sessionUser: SessionUser = {
    userId: resp.userId,
    name: resp.name,
    email: username,
    role: normalizeRole(resp.role),
    cafeId: resp.cafeId ?? null,
    branchId: resp.branchId ?? null,
    cafeName: resp.cafeName ?? "",
    branchName: resp.branchName ?? "",
    mustChangePassword: resp.mustChangePassword ?? false,
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  window.dispatchEvent(new Event("brewlytics-auth"));
  return sessionUser;
}

export function signIn(user: SessionUser) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event("brewlytics-auth"));
}

export function signOut() {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("brewlytics-auth"));
}

// ---------------------------------------------------------------------------
// Session hook
// ---------------------------------------------------------------------------

export function useSession() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(read());
    setReady(true);
    const handler = () => setUser(read());
    window.addEventListener("brewlytics-auth", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("brewlytics-auth", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  return { user, ready };
}

export const roleHome: Record<string, string> = {
  platform: "/platform",
  SuperAdmin: "/platform",
  Owner: "/dashboard",
  Manager: "/dashboard",
  Accountant: "/dashboard",
  Cashier: "/dashboard",
  // Legacy lowercase
  owner: "/dashboard",
  manager: "/dashboard",
  accountant: "/dashboard",
  cashier: "/dashboard",
};

