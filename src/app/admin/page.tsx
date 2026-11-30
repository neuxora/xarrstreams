import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getServerSession, isAdminEmail, resolveIsAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "XarrStreams operational admin dashboard.",
};

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/profile?authError=admin_required");
  }

  let authorized = isAdminEmail(session.email);
  if (!authorized) {
    const db = getDb();
    if (db) {
      const rows = await db
        .select({ email: users.email, role: users.role })
        .from(users)
        .where(eq(users.id, session.userId))
        .limit(1);
      if (rows.length > 0) {
        authorized = resolveIsAdmin(rows[0].email, rows[0].role);
      }
    }
  }

  if (!authorized) {
    redirect("/profile?authError=admin_required");
  }

  return <AdminDashboardClient currentUserId={session.userId} />;
}
