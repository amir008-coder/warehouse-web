import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import PresenceHeartbeat from "@/components/PresenceHeartbeat";
import { getCurrentAccess } from "@/lib/access";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (access.user.mustChangePassword) redirect("/change-password");

  return (
    <div className="app-shell min-h-screen flex">
      <PresenceHeartbeat />
      <Sidebar user={access.user} permissions={access.permissions} />
      <main className="main-content flex-1 min-w-0 p-6">{children}</main>
    </div>
  );
}
