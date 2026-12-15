import { redirect } from "next/navigation";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";
import DashboardShell from "@/components/DashboardShell";
import { getCurrentAccess } from "@/lib/access";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (access.user.mustChangePassword) redirect("/change-password");

  return (
    <>
      <PresenceHeartbeat />
      <DashboardShell user={access.user} permissions={access.permissions}>{children}</DashboardShell>
    </>
  );
}
