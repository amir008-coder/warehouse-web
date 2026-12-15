import { redirect } from "next/navigation";
import { getCurrentAccess } from "@/lib/access";
import AssistantChat from "@/components/AssistantChat";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("assistant.use")) redirect("/dashboard/no-access");
  return <AssistantChat userId={access.user.id} userName={access.user.name} />;
}
