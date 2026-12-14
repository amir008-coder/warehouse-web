import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolvePermissions, type PermissionKey } from "@/lib/permissions";

export async function getCurrentAccess() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      isActive: true,
      permissions: true,
      mustChangePassword: true,
    },
  });

  if (!user || !user.isActive) return null;

  return {
    session,
    user,
    permissions: resolvePermissions(user.role, user.permissions),
  };
}

export async function currentUserCan(permission: PermissionKey): Promise<boolean> {
  const access = await getCurrentAccess();
  return Boolean(access?.permissions.includes(permission));
}
