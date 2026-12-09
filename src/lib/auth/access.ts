import type { AccessLevel, SessionUser } from "@/types/auth";
import { HUB_PATH, PARTNERS_PATH } from "@/lib/auth/routes";
import { USER_MANAGEMENT_PATH, canAccessUserManagement } from "@/lib/auth/admin-users-auth";
import { ONBOARDING_QUIZ_PATH, ONBOARDING_REVIEW_PATH, sessionNeedsOnboarding } from "@/lib/auth/onboarding-gate";

/** Route prefixes each access level may visit. Admin uses wildcard. */
export const ACCESS_ROUTE_PREFIXES: Record<AccessLevel, string[] | "*"> = {
  admin: "*",
  rop: [HUB_PATH, "/analytics", "/os", "/ad-analytics", "/predictive", "/rop", "/training", "/products", "/motivation", "/utm", "/sales", "/marketing", "/product", "/finance", "/me", ONBOARDING_QUIZ_PATH, USER_MANAGEMENT_PATH],
  mop: [HUB_PATH, "/training", "/motivation", "/me", ONBOARDING_QUIZ_PATH],
  partner: [PARTNERS_PATH]
};

/** Admin-only configuration area. */
export const ADMIN_ROUTE_PREFIXES = ["/admin"];

export function canAccessRoute(accessLevel: AccessLevel, pathname: string): boolean {
  const normalized = normalizePath(pathname);

  if (normalized.startsWith(USER_MANAGEMENT_PATH)) {
    return canAccessUserManagement(accessLevel);
  }

  if (ADMIN_ROUTE_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return accessLevel === "admin";
  }

  if (normalized === ONBOARDING_REVIEW_PATH || normalized.startsWith(`${ONBOARDING_REVIEW_PATH}/`)) {
    return accessLevel === "admin" || accessLevel === "rop";
  }

  if (normalized.startsWith("/training/admin")) {
    return accessLevel === "admin";
  }

  if (normalized.startsWith("/training/supervisors")) {
    return accessLevel === "admin" || accessLevel === "rop";
  }

  // Digital twin (P&L and scenarios, linked as "P&L" from the analytics sidebar): admin and ROP.
  if (normalized.startsWith("/digital-twin")) {
    return accessLevel === "admin" || accessLevel === "rop";
  }

  // Motivation board is for the whole sales team, including managers (mop).
  if (normalized === "/motivation" || normalized.startsWith("/motivation/")) {
    return accessLevel === "admin" || accessLevel === "rop" || accessLevel === "mop";
  }

  if (normalized === "/me" || normalized.startsWith("/me/")) {
    return accessLevel === "admin" || accessLevel === "rop" || accessLevel === "mop";
  }

  const allowed = ACCESS_ROUTE_PREFIXES[accessLevel];
  if (allowed === "*") return true;

  return allowed.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`));
}

export function canSeeOfficeSection(accessLevel: AccessLevel, href: string): boolean {
  return canAccessRoute(accessLevel, href);
}

/**
 * Data APIs → the page whose access rule they follow. Middleware answers 403 when
 * canAccessRoute(level, page) is false, so a manager cannot pull owner dashboards by URL.
 * Routes not listed here keep their own checks (training, me, motivation, partners, auth...).
 */
export const API_ROUTE_GATES: Array<{ prefix: string; page: string }> = [
  { prefix: "/api/analytics", page: "/os" },
  { prefix: "/api/company-snapshot", page: "/analytics" },
  { prefix: "/api/financial-report", page: "/finance" },
  { prefix: "/api/planning", page: "/digital-twin" },
  { prefix: "/api/predictive", page: "/predictive" },
  { prefix: "/api/conversations", page: "/rop" },
  { prefix: "/api/manager-dialogs", page: "/rop" },
  { prefix: "/api/rop", page: "/rop" },
  { prefix: "/api/landings", page: "/marketing" },
  { prefix: "/api/marketing", page: "/marketing" },
  { prefix: "/api/payroll", page: "/sales" },
  { prefix: "/api/sales", page: "/sales" },
  { prefix: "/api/product-passports", page: "/products" },
  { prefix: "/api/training/admin", page: "/training/admin" },
  { prefix: "/api/training/supervisors", page: "/training/supervisors" },
  { prefix: "/api/training/users", page: "/training/supervisors" }
];

/** Public product viewer API stays public; everything else under /api/products is the /products cabinet. */
function apiGatePage(pathname: string): string | null {
  const normalized = normalizePath(pathname);
  if (normalized === "/api/products" || (normalized.startsWith("/api/products/") && !normalized.startsWith("/api/products/public"))) {
    return "/products";
  }
  const rule = API_ROUTE_GATES.find((item) => normalized === item.prefix || normalized.startsWith(`${item.prefix}/`));
  return rule?.page ?? null;
}

export function canAccessApi(accessLevel: AccessLevel, pathname: string): boolean {
  const page = apiGatePage(pathname);
  if (!page) return true;
  return canAccessRoute(accessLevel, page);
}

export function homePathForSession(session: Pick<SessionUser, "accessLevel" | "ob">): string {
  if (sessionNeedsOnboarding(session)) return ONBOARDING_QUIZ_PATH;
  return homePathForAccessLevel(session.accessLevel);
}

export function homePathForAccessLevel(level: AccessLevel): string {
  if (level === "partner") return PARTNERS_PATH;
  return HUB_PATH;
}

export function accessLevelLabel(level: AccessLevel): string {
  switch (level) {
    case "admin":
      return "Администратор";
    case "rop":
      return "РОП";
    case "mop":
      return "Менеджер";
    case "partner":
      return "Партнёр";
  }
}

export function accessLevelScope(level: AccessLevel): string {
  switch (level) {
    case "admin":
      return "все разделы кабинета, включая цифровой двойник";
    case "rop":
      return "все разделы рабочего кабинета, как у администратора (кроме управления партнёрами и админ-панели обучения); квиз-онбординг не нужен";
    case "mop":
      return "база знаний, обучение и мотивация";
    case "partner":
      return "кабинет партнёрской программы";
  }
}

function normalizePath(pathname: string): string {
  if (!pathname || pathname === "") return "/";
  const withoutQuery = pathname.split("?")[0] ?? pathname;
  if (withoutQuery.length > 1 && withoutQuery.endsWith("/")) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery;
}
