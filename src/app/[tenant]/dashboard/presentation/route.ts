import type { NextRequest } from "next/server";
import { requireExportAccess } from "@/shared/reports/export-guard";
import { buildPresentationBuffer } from "@/modules/dashboard/reports/presentation.service";

function currentMonth() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ tenant: string }> }
) {
  const { tenant: tenantId } = await params;
  const access = await requireExportAccess(tenantId);
  if (access instanceof Response) return access;

  const month = request.nextUrl.searchParams.get("month") ?? currentMonth();
  const buffer = await buildPresentationBuffer(tenantId, month);

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "Content-Disposition": `attachment; filename="apresentacao-${month}.pptx"`,
    },
  });
}
