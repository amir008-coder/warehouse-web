import { prisma } from "./prisma";

export type AuditAction =
  | "LOGIN_SUCCESS"
  | "LOGIN_FAILED"
  | "LOGOUT"
  | "BOOTSTRAP_ADMIN"
  | "CREATE_ITEM"
  | "UPDATE_ITEM"
  | "DELIVER"
  | "ARCHIVE_ITEM"
  | "CREATE_USER"
  | "UPDATE_USER"
  | "CHANGE_ROLE"
  | "DEACTIVATE_USER"
  | "ACTIVATE_USER"
  | "BACKUP"
  | "RESTORE"
  | "CHANGE_PASSWORD"
  | "VIEW_ONLINE_USERS"
  | "VIEW_ACTIVITY_LOG";

interface AuditParams {
  userId?: string | null;
  action: AuditAction | string;
  entityType?: string;
  entityId?: string | number | null;
  details?: Record<string, unknown> | string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function writeAuditLog(params: AuditParams) {
  try {
    const details =
      typeof params.details === "string"
        ? params.details
        : params.details
          ? JSON.stringify(params.details)
          : null;

    await prisma.auditLog.create({
      data: {
        userId: params.userId || null,
        action: params.action,
        entityType: params.entityType || null,
        entityId: params.entityId != null ? String(params.entityId) : null,
        details,
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent || null,
      },
    });
  } catch (err) {
    // Never break the main flow because of audit failure
    console.error("Audit log write failed:", err);
  }
}

export async function touchLastSeen(userId: string) {
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { lastSeenAt: new Date() },
    });
  } catch {
    // ignore
  }
}
