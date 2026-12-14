import { redirect } from "next/navigation";
import { getCurrentAccess } from "@/lib/access";
import NewItemForm from "@/components/items/NewItemForm";

export default async function NewItemPage() {
  const access = await getCurrentAccess();
  if (!access) redirect("/login");
  if (!access.permissions.includes("items.create")) redirect("/dashboard/no-access");
  return <NewItemForm />;
}
