import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccess } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

function requestMeta(req: NextRequest) {
  return {
    ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
    userAgent: req.headers.get("user-agent"),
  };
}

type LineSpecification = { label: string; value: string };
function parseLineSpecifications(value: unknown, lineNumber: number, allowMissing = false): LineSpecification[] | null {
  if (value === undefined && allowMissing) return null;
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 20) throw new Error(`قلم ${lineNumber}: حداکثر ۲۰ مشخصه اختصاصی قابل ثبت است.`);
  const parsed = value.map((field: unknown) => {
    if (!field || typeof field !== "object" || Array.isArray(field)) throw new Error(`قلم ${lineNumber}: ساختار مشخصه اختصاصی معتبر نیست.`);
    const row = field as Record<string, unknown>;
    const label = typeof row.label === "string" ? row.label.trim() : "";
    const specValue = typeof row.value === "string" ? row.value.trim() : "";
    if (!label || !specValue || label.length > 60 || specValue.length > 300) throw new Error(`قلم ${lineNumber}: عنوان مشخصه (حداکثر ۶۰) و مقدار (حداکثر ۳۰۰ نویسه) الزامی است.`);
    return { label, value: specValue };
  });
  const labels = parsed.map((item) => item.label.toLocaleLowerCase());
  if (new Set(labels).size !== labels.length) throw new Error(`قلم ${lineNumber}: عنوان مشخصه‌های اختصاصی نباید تکراری باشد.`);
  return parsed;
}

export async function POST(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("items.create")) return NextResponse.json({ error: "اجازه ثبت درخواست ندارید" }, { status: 403 });

  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "ساختار درخواست معتبر نیست." }, { status: 400 });
    const requestNumber = typeof body.requestNumber === "string" ? body.requestNumber.trim() : "";
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";
    const department = typeof body.department === "string" ? body.department.trim() : "";
    const requestedFor = typeof body.requestedFor === "string" ? body.requestedFor.trim() : "";
    const deliveryLocation = typeof body.deliveryLocation === "string" ? body.deliveryLocation.trim() : "";
    const deliveryContact = typeof body.deliveryContact === "string" ? body.deliveryContact.trim() : "";
    const costCenter = typeof body.costCenter === "string" ? body.costCenter.trim() : "";
    const purpose = typeof body.purpose === "string" ? body.purpose.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const priority = typeof body.priority === "string" ? body.priority : "NORMAL";
    const neededByDate = typeof body.neededByDate === "string" && body.neededByDate.trim() ? body.neededByDate.trim() : null;
    const validPriorities = ["LOW", "NORMAL", "HIGH", "URGENT"];
    const rawItems = Array.isArray(body.items) ? body.items : [body];

    if (!requestNumber || requestNumber.length > 80) return NextResponse.json({ error: "شماره درخواست الزامی است و حداکثر ۸۰ نویسه دارد." }, { status: 400 });
    if (!validPriorities.includes(priority)) return NextResponse.json({ error: "اولویت درخواست معتبر نیست." }, { status: 400 });
    if ([orderNumber, department, requestedFor, deliveryContact].some((x) => x.length > 120) || deliveryLocation.length > 160 || costCenter.length > 80 || purpose.length > 1000 || notes.length > 3000) {
      return NextResponse.json({ error: "طول یکی از فیلدهای درخواست بیش از حد مجاز است." }, { status: 400 });
    }
    if (neededByDate && (!/^\d{4}-\d{2}-\d{2}$/.test(neededByDate) || Number.isNaN(Date.parse(`${neededByDate}T00:00:00Z`)) || new Date(`${neededByDate}T00:00:00Z`).toISOString().slice(0, 10) !== neededByDate)) return NextResponse.json({ error: "تاریخ موردنیاز معتبر نیست." }, { status: 400 });
    if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > 100) return NextResponse.json({ error: "در هر درخواست باید بین ۱ تا ۱۰۰ قلم کالا ثبت شود." }, { status: 400 });

    const items = rawItems.map((row: unknown, index: number) => {
      if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error(`ساختار قلم شماره ${index + 1} معتبر نیست.`);
      const values = row as Record<string, unknown>;
      const itemType = typeof values.itemType === "string" ? values.itemType.trim() : "";
      const itemCode = typeof values.itemCode === "string" ? values.itemCode.trim() : "";
      const unit = typeof values.unit === "string" ? values.unit.trim() : "";
      const description = typeof values.description === "string" ? values.description.trim() : "";
      const specifications = parseLineSpecifications(values.specifications, index + 1) || [];
      const requestedQuantity = Number(values.requestedQuantity);
      if (!itemType || itemType.length > 160) throw new Error(`نام/شرح قلم شماره ${index + 1} الزامی است و حداکثر ۱۶۰ نویسه دارد.`);
      if (itemCode.length > 80 || unit.length < 1 || unit.length > 40 || description.length > 1000) throw new Error(`اطلاعات قلم شماره ${index + 1} معتبر نیست.`);
      if (!Number.isSafeInteger(requestedQuantity) || requestedQuantity <= 0) throw new Error(`مقدار قلم شماره ${index + 1} باید عدد صحیح و بیشتر از صفر باشد.`);
      return { itemType, itemCode, unit, description, specifications, requestedQuantity };
    });

    if (body.customFields !== undefined && !Array.isArray(body.customFields)) return NextResponse.json({ error: "ساختار فیلدهای اختصاصی معتبر نیست." }, { status: 400 });
    if (Array.isArray(body.customFields) && body.customFields.length > 50) return NextResponse.json({ error: "حداکثر ۵۰ فیلد اختصاصی برای هر درخواست قابل ثبت است." }, { status: 400 });
    const customFields = Array.isArray(body.customFields)
      ? body.customFields.flatMap((field: unknown, index: number) => {
          if (!field || typeof field !== "object" || Array.isArray(field)) throw new Error(`فیلد اختصاصی ${index + 1} ساختار معتبر ندارد.`);
          const values = field as Record<string, unknown>;
          const label = typeof values.label === "string" ? values.label.trim() : "";
          const value = typeof values.value === "string" ? values.value.trim() : "";
          if (!label && !value) return [];
          if (!label || !value || label.length > 60 || value.length > 300) throw new Error(`فیلد اختصاصی ${index + 1}: عنوان و مقدار الزامی است (حداکثر ۶۰ و ۳۰۰ نویسه).`);
          return [{ label, value }];
        })
      : [];

    const today = new Date().toISOString().slice(0, 10);
    const created = await prisma.$transaction(async (tx) => {
      const header = await tx.requestHeader.create({
        data: {
          requestNumber, orderNumber, department, requestedFor, deliveryLocation, deliveryContact, costCenter, purpose, priority,
          neededByDate, notes, customFields: JSON.stringify(customFields), status: "SUBMITTED",
          submittedById: access.user.id,
        },
      });

      const createdItems = [];
      for (const row of items) {
        const line = await tx.warehouseItem.create({
          data: {
            requestDate: today, requestNumber, itemType: row.itemType, itemCode: row.itemCode,
            orderNumber, requestedQuantity: row.requestedQuantity, deliveredQuantity: 0,
            remainingQuantity: row.requestedQuantity, unit: row.unit, description: row.description,
            specifications: JSON.stringify(row.specifications),
          },
        });
        createdItems.push(line);
      }

      await tx.auditLog.create({
        data: {
          userId: access.user.id, action: "CREATE_REQUEST", entityType: "RequestHeader", entityId: header.id,
          details: JSON.stringify({
            requestNumber, lineCount: createdItems.length, priority, department, requestedFor,
            deliveryLocation, deliveryContact, costCenter, neededByDate,
            items: createdItems.map((item) => ({ id: item.id, itemType: item.itemType, itemCode: item.itemCode,
              requestedQuantity: item.requestedQuantity, unit: item.unit, description: item.description,
              specifications: item.specifications })),
          }),
          ipAddress: requestMeta(req).ipAddress, userAgent: requestMeta(req).userAgent,
        },
      });
      return { header, items: createdItems };
    });

    return NextResponse.json({ success: true, requestId: created.header.id, requestNumber, ids: created.items.map((item) => item.id), id: created.items[0]?.id });
  } catch (error) {
    if (error instanceof Error && (error.message.startsWith("نام/شرح") || error.message.startsWith("اطلاعات قلم") || error.message.startsWith("مقدار قلم") || error.message.startsWith("ساختار قلم") || error.message.startsWith("فیلد اختصاصی ") || error.message.startsWith("قلم "))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "شماره درخواست تکراری است؛ شماره دیگری انتخاب کنید." }, { status: 409 });
    }
    console.error("Create request failed:", error);
    return NextResponse.json({ error: "ثبت درخواست با خطا روبرو شد. اطلاعات واردشده را بررسی کنید." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("items.update")) return NextResponse.json({ error: "اجازه ویرایش درخواست‌ها را ندارید" }, { status: 403 });

  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "ساختار درخواست معتبر نیست." }, { status: 400 });

    const id = Number(body.id);
    const requestNumber = typeof body.requestNumber === "string" ? body.requestNumber.trim() : "";
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";
    const headerInput = body.requestHeader && typeof body.requestHeader === "object" && !Array.isArray(body.requestHeader)
      ? body.requestHeader as Record<string, unknown> : null;
    const headerText = (key: string, max: number) => typeof headerInput?.[key] === "string"
      ? String(headerInput[key]).trim().slice(0, max) : "";

    if (!Number.isSafeInteger(id) || id <= 0 || !requestNumber || requestNumber.length > 80 || orderNumber.length > 120) {
      return NextResponse.json({ error: "شناسه، شماره درخواست یا شماره سفارش معتبر نیست." }, { status: 400 });
    }

    if (headerInput) {
      const validPriority = ["LOW", "NORMAL", "HIGH", "URGENT"].includes(headerText("priority", 10));
      const dateRaw = typeof headerInput.neededByDate === "string" ? headerInput.neededByDate.trim() : "";
      const date = headerText("neededByDate", 10);
      const headerLimits: Record<string, number> = { department: 120, requestedFor: 120, deliveryLocation: 160, deliveryContact: 120, costCenter: 80, purpose: 1000, notes: 3000 };
      const exceedsHeaderLimit = Object.entries(headerLimits).some(([key, max]) =>
        typeof headerInput[key] === "string" && String(headerInput[key]).trim().length > max
      );
      if (!validPriority || exceedsHeaderLimit || dateRaw.length > 10 || (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date)
        || Number.isNaN(Date.parse(`${date}T00:00:00Z`))
        || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date))) {
        return NextResponse.json({ error: "یکی از مشخصات کلی درخواست معتبر نیست یا بیش از حد مجاز است." }, { status: 400 });
      }
      if (headerInput.customFields !== undefined && !Array.isArray(headerInput.customFields)) {
        return NextResponse.json({ error: "فیلدهای اختصاصی ساختار معتبر ندارند." }, { status: 400 });
      }
      if (Array.isArray(headerInput.customFields) && headerInput.customFields.length > 50) {
        return NextResponse.json({ error: "حداکثر ۵۰ فیلد اختصاصی قابل ثبت است." }, { status: 400 });
      }
    }

    const existing = await prisma.warehouseItem.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "قلم درخواست پیدا نشد." }, { status: 404 });

    const requestLinesProvided = body.requestLines !== undefined;
    if (requestLinesProvided && !Array.isArray(body.requestLines)) {
      return NextResponse.json({ error: "فهرست اقلام درخواست معتبر نیست." }, { status: 400 });
    }

    const rawLines: unknown[] = requestLinesProvided ? body.requestLines : [{
      id: existing.id, itemType: body.itemType, itemCode: body.itemCode, unit: body.unit,
      requestedQuantity: body.requestedQuantity, description: body.description, specifications: body.specifications,
    }];
    if (rawLines.length < 1 || rawLines.length > 100) {
      return NextResponse.json({ error: "هر درخواست باید بین ۱ تا ۱۰۰ قلم داشته باشد." }, { status: 400 });
    }

    const parsedLines = rawLines.map((raw, index) => {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error(`قلم ${index + 1}: ساختار معتبر نیست.`);
      const row = raw as Record<string, unknown>;
      const lineId = row.id === null || row.id === undefined || row.id === "" ? null : Number(row.id);
      const itemType = typeof row.itemType === "string" ? row.itemType.trim() : "";
      const itemCode = typeof row.itemCode === "string" ? row.itemCode.trim() : "";
      const unit = typeof row.unit === "string" ? row.unit.trim() : "";
      const description = typeof row.description === "string" ? row.description.trim() : "";
      const specifications = parseLineSpecifications(row.specifications, index + 1, true);
      const requestedQuantity = Number(row.requestedQuantity);
      if (lineId !== null && (!Number.isSafeInteger(lineId) || lineId <= 0)) throw new Error(`قلم ${index + 1}: شناسه نامعتبر است.`);
      if (!itemType || itemType.length > 160) throw new Error(`قلم ${index + 1}: نام یا شرح کالا الزامی و حداکثر ۱۶۰ نویسه است.`);
      if (itemCode.length > 80 || !unit || unit.length > 40 || description.length > 1000) throw new Error(`قلم ${index + 1}: کد، واحد یا توضیحات معتبر نیست.`);
      if (!Number.isSafeInteger(requestedQuantity) || requestedQuantity <= 0) throw new Error(`قلم ${index + 1}: مقدار باید عدد صحیح و بیشتر از صفر باشد.`);
      return { id: lineId, itemType, itemCode, unit, description, specifications, requestedQuantity };
    });

    const customFields = headerInput && Array.isArray(headerInput.customFields)
      ? headerInput.customFields.flatMap((field: unknown, index: number) => {
          if (!field || typeof field !== "object" || Array.isArray(field)) throw new Error(`فیلد اختصاصی ${index + 1} ساختار معتبر ندارد.`);
          const value = field as Record<string, unknown>;
          const label = typeof value.label === "string" ? value.label.trim() : "";
          const fieldValue = typeof value.value === "string" ? value.value.trim() : "";
          if (!label && !fieldValue) return [];
          if (!label || !fieldValue || label.length > 60 || fieldValue.length > 300) throw new Error(`فیلد اختصاصی ${index + 1}: عنوان و مقدار الزامی است (حداکثر ۶۰ و ۳۰۰ نویسه).`);
          return [{ label, value: fieldValue }];
        })
      : null;

    const updateResult = await prisma.$transaction(async (tx) => {
      const groupBefore = await tx.warehouseItem.findMany({
        where: { requestNumber: existing.requestNumber },
        include: { _count: { select: { deliveries: true } } },
        orderBy: { id: "asc" },
      });
      const existingById = new Map(groupBefore.map((line) => [line.id, line]));
      const submittedIds = parsedLines.flatMap((line) => line.id === null ? [] : [line.id]);
      if (new Set(submittedIds).size !== submittedIds.length) throw new Error("شناسه یک قلم بیش از یک بار ارسال شده است.");
      for (const line of parsedLines) {
        if (line.id !== null && !existingById.has(line.id)) throw new Error("یکی از اقلام به این درخواست تعلق ندارد؛ صفحه را تازه‌سازی کنید.");
      }

      const headerBeforeRow = await tx.requestHeader.findUnique({ where: { requestNumber: existing.requestNumber } });
      const headerBefore = headerBeforeRow ? {
        requestNumber: headerBeforeRow.requestNumber, orderNumber: headerBeforeRow.orderNumber,
        department: headerBeforeRow.department, requestedFor: headerBeforeRow.requestedFor,
        deliveryLocation: headerBeforeRow.deliveryLocation, deliveryContact: headerBeforeRow.deliveryContact,
        costCenter: headerBeforeRow.costCenter, purpose: headerBeforeRow.purpose,
        priority: headerBeforeRow.priority, neededByDate: headerBeforeRow.neededByDate,
        notes: headerBeforeRow.notes, customFields: headerBeforeRow.customFields,
      } : null;

      const headerData = headerInput ? {
        department: headerText("department", 120), requestedFor: headerText("requestedFor", 120),
        deliveryLocation: headerText("deliveryLocation", 160), deliveryContact: headerText("deliveryContact", 120),
        costCenter: headerText("costCenter", 80), purpose: headerText("purpose", 1000),
        priority: headerText("priority", 10), neededByDate: headerText("neededByDate", 10) || null,
        notes: headerText("notes", 3000),
        ...(customFields !== null ? { customFields: JSON.stringify(customFields) } : {}),
      } : {};

      // Removing a line is allowed only if no delivery has ever been recorded for it.
      const removedLines = requestLinesProvided ? groupBefore.filter((line) => !submittedIds.includes(line.id)) : [];
      for (const line of removedLines) {
        if (line.deliveredQuantity > 0 || line._count.deliveries > 0) {
          throw new Error(`قلم «${line.itemType}» سابقه تحویل دارد و برای حفظ سوابق قابل حذف نیست.`);
        }
      }
      if (removedLines.length) {
        await tx.warehouseItem.deleteMany({ where: { id: { in: removedLines.map((line) => line.id) }, deliveredQuantity: 0, deliveries: { none: {} } } });
      }

      if (headerBeforeRow) {
        await tx.requestHeader.update({ where: { id: headerBeforeRow.id }, data: { requestNumber, orderNumber, ...headerData } });
      } else {
        await tx.requestHeader.create({ data: { requestNumber, orderNumber, status: "LEGACY", ...headerData } });
      }

      if (requestNumber !== existing.requestNumber || orderNumber !== existing.orderNumber) {
        await tx.warehouseItem.updateMany({ where: { requestNumber: existing.requestNumber }, data: { requestNumber, orderNumber } });
      }

      const savedLines = [];
      const today = new Date().toISOString().slice(0, 10);
      for (const line of parsedLines) {
        if (line.id !== null) {
          const previous = existingById.get(line.id)!;
          if (previous.deliveredQuantity > 0 && (previous.itemType !== line.itemType || previous.itemCode !== line.itemCode || previous.unit !== line.unit)) {
            throw new Error(`مشخصات هویتی قلم «${previous.itemType}» پس از ثبت تحویل قابل تغییر نیست؛ فقط توضیحات و مقدار باقی‌مانده را اصلاح کنید.`);
          }
          if (previous.deliveredQuantity > 0 && line.specifications !== null) {
            let previousSpecifications: LineSpecification[] = [];
            try {
              previousSpecifications = parseLineSpecifications(JSON.parse(previous.specifications || "[]"), 1) || [];
            } catch {
              previousSpecifications = [];
            }
            if (JSON.stringify(previousSpecifications) !== JSON.stringify(line.specifications)) {
              throw new Error(`مشخصات اختصاصی قلم «${previous.itemType}» پس از ثبت تحویل قابل تغییر نیست.`);
            }
          }
          if (line.requestedQuantity < previous.deliveredQuantity) {
            throw new Error(`مقدار قلم «${previous.itemType}» نمی‌تواند کمتر از مقدار تحویل‌شده (${previous.deliveredQuantity}) باشد.`);
          }
          const saved = await tx.warehouseItem.update({
            where: { id: line.id },
            data: {
              requestNumber, orderNumber, itemType: line.itemType, itemCode: line.itemCode,
              unit: line.unit, description: line.description, requestedQuantity: line.requestedQuantity,
              remainingQuantity: line.requestedQuantity - previous.deliveredQuantity,
              ...(line.specifications !== null ? { specifications: JSON.stringify(line.specifications) } : {}),
            },
          });
          savedLines.push(saved);
        } else {
          const saved = await tx.warehouseItem.create({
            data: {
              requestDate: today, requestNumber, orderNumber, itemType: line.itemType,
              itemCode: line.itemCode, unit: line.unit, description: line.description,
              specifications: JSON.stringify(line.specifications || []),
              requestedQuantity: line.requestedQuantity, deliveredQuantity: 0,
              remainingQuantity: line.requestedQuantity,
            },
          });
          savedLines.push(saved);
        }
      }

      const headerAfterRow = await tx.requestHeader.findUnique({ where: { requestNumber } });
      const headerAfter = headerAfterRow ? {
        requestNumber: headerAfterRow.requestNumber, orderNumber: headerAfterRow.orderNumber,
        department: headerAfterRow.department, requestedFor: headerAfterRow.requestedFor,
        deliveryLocation: headerAfterRow.deliveryLocation, deliveryContact: headerAfterRow.deliveryContact,
        costCenter: headerAfterRow.costCenter, purpose: headerAfterRow.purpose,
        priority: headerAfterRow.priority, neededByDate: headerAfterRow.neededByDate,
        notes: headerAfterRow.notes, customFields: headerAfterRow.customFields,
      } : null;
      const lineAudit = {
        before: groupBefore.map((line) => ({ id: line.id, itemType: line.itemType, itemCode: line.itemCode, requestedQuantity: line.requestedQuantity, deliveredQuantity: line.deliveredQuantity, unit: line.unit, description: line.description, specifications: line.specifications, removed: removedLines.some((removed) => removed.id === line.id) })),
        after: savedLines.map((line) => ({ id: line.id, itemType: line.itemType, itemCode: line.itemCode, requestedQuantity: line.requestedQuantity, deliveredQuantity: line.deliveredQuantity, unit: line.unit, description: line.description, specifications: line.specifications })),
      };
      await tx.auditLog.create({
        data: {
          userId: access.user.id, action: "UPDATE_ITEM", entityType: "RequestHeader",
          entityId: headerAfterRow?.id || String(existing.id),
          details: JSON.stringify({ requestNumber, lines: lineAudit, requestHeader: { before: headerBefore, after: headerAfter } }),
          ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
          userAgent: req.headers.get("user-agent"),
        },
      });
      return { lines: savedLines, removedCount: removedLines.length };
    });

    return NextResponse.json({ success: true, requestNumber, ids: updateResult.lines.map((line) => line.id), removedCount: updateResult.removedCount });
  } catch (error) {
    if (error instanceof Error && (error.message.startsWith("قلم ") || error.message.startsWith("شناسه ") || error.message.startsWith("یکی از اقلام") || error.message.startsWith("مشخصات هویتی") || error.message.startsWith("مقدار قلم") || error.message.startsWith("فیلد اختصاصی ") || error.message.startsWith("قلم «"))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "شماره درخواست تکراری است؛ شماره دیگری انتخاب کنید." }, { status: 409 });
    }
    console.error("Update request failed:", error);
    return NextResponse.json({ error: "ویرایش درخواست با خطا روبرو شد" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const access = await getCurrentAccess();
  if (!access) return NextResponse.json({ error: "ابتدا وارد سامانه شوید" }, { status: 401 });
  if (!access.permissions.includes("items.delete")) return NextResponse.json({ error: "اجازه حذف درخواست‌ها را ندارید" }, { status: 403 });

  try {
    const id = Number(new URL(req.url).searchParams.get("id"));
    if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "شناسه درخواست معتبر نیست" }, { status: 400 });

    const item = await prisma.warehouseItem.findUnique({
      where: { id },
      include: { _count: { select: { deliveries: true } } },
    });
    if (!item) return NextResponse.json({ error: "درخواست پیدا نشد" }, { status: 404 });
    if (item.deliveredQuantity > 0 || item._count.deliveries > 0) {
      return NextResponse.json({ error: "درخواستی که تحویل برای آن ثبت شده قابل حذف نیست؛ برای حفظ سوابق، آن را نگه دارید." }, { status: 409 });
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const result = await tx.warehouseItem.deleteMany({ where: { id, deliveredQuantity: 0, deliveries: { none: {} } } });
      if (result.count !== 1) return 0;
      const remainingLines = await tx.warehouseItem.count({ where: { requestNumber: item.requestNumber } });
      if (remainingLines === 0) await tx.requestHeader.deleteMany({ where: { requestNumber: item.requestNumber } });
      return result.count;
    });
    if (deleted !== 1) return NextResponse.json({ error: "وضعیت درخواست تغییر کرده است؛ صفحه را تازه‌سازی کنید." }, { status: 409 });
    await writeAuditLog({
      userId: access.user.id, action: "DELETE_ITEM", entityType: "WarehouseItem", entityId: id,
      details: { requestNumber: item.requestNumber, itemType: item.itemType, itemCode: item.itemCode, requestedQuantity: item.requestedQuantity, unit: item.unit },
      ...requestMeta(req),
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete item failed:", error);
    return NextResponse.json({ error: "حذف درخواست با خطا روبرو شد" }, { status: 500 });
  }
}
