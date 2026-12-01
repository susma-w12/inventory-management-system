import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { getDashboardPathForRole } from "@/lib/auth/roles";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  const ctx = await getAuthContext();

  if (!ctx.authenticated) {
    redirect("/login");
  }

  if (ctx.reason === "EMAIL_UNVERIFIED") {
    redirect("/login?error=email_unverified");
  }

  if (ctx.reason === "PENDING_APPROVAL" || ctx.reason === "ORG_NOT_ACTIVE") {
    redirect("/pending-approval");
  }

  if (ctx.reason === "OK" && ctx.user) {
    redirect(getDashboardPathForRole(ctx.user.role));
  }

  redirect("/login");
}
