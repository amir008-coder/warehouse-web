import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const LEASE_MS = 90_000;
const SESSION_ID_PATTERN = /^[a-zA-Z0-9-]{16,80}$/;

function readSessionId(value: unknown) {
  return typeof value === "string" && SESSION_ID_PATTERN.test(value) ? value : null;
}

export async function POST(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "غیرمجاز" }, { status: 401 });

  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "بدنه درخواست معتبر نیست" }, { status: 400 });
    const sessionId = readSessionId(body.sessionId);
    if (!sessionId) return NextResponse.json({ error: "شناسه نشست معتبر نیست" }, { status: 400 });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + LEASE_MS);
    const existing = await prisma.presenceSession.findUnique({ where: { id: sessionId }, select: { userId: true } });
    if (existing && existing.userId !== access.user.id) {
      return NextResponse.json({ error: "شناسه نشست به حساب دیگری تعلق دارد" }, { status: 409 });
    }

    await prisma.$transaction([
      prisma.presenceSession.upsert({
        where: { id: sessionId },
        create: {
          id: sessionId, userId: access.user.id, lastHeartbeatAt: now, expiresAt,
          userAgent: req.headers.get("user-agent")?.slice(0, 500) || null,
        },
        update: {
          lastHeartbeatAt: now, expiresAt, endedAt: null,
          userAgent: req.headers.get("user-agent")?.slice(0, 500) || null,
        },
      }),
      prisma.user.update({ where: { id: access.user.id }, data: { lastSeenAt: now } }),
    ]);

    return NextResponse.json({ success: true, expiresAt: expiresAt.toISOString(), serverTime: now.toISOString(), leaseSeconds: LEASE_MS / 1000 }, {
      headers: { "Cache-Control": "no-store, max-age=0, must-revalidate", Pragma: "no-cache" },
    });
  } catch (error) {
    console.error("Presence heartbeat failed:", error);
    return NextResponse.json({ error: "ثبت وضعیت حضور انجام نشد" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ success: true });
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "بدنه درخواست معتبر نیست" }, { status: 400 });
    const sessionId = readSessionId(body.sessionId);
    if (!sessionId) return NextResponse.json({ error: "شناسه نشست معتبر نیست" }, { status: 400 });
    const endedAt = new Date();
    const result = await prisma.presenceSession.updateMany({
      where: { id: sessionId, userId: access.user.id, endedAt: null },
      data: { endedAt, expiresAt: endedAt },
    });
    return NextResponse.json({ success: true, ended: result.count > 0 }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Presence end failed:", error);
    return NextResponse.json({ error: "پایان نشست ثبت نشد" }, { status: 500 });
  }
}
