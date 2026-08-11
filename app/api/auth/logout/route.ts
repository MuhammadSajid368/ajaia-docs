import { clearDemoSession } from "@/lib/auth";
import { jsonOk, toErrorResponse } from "@/lib/api/response";

export async function POST() {
  try {
    await clearDemoSession();
    return jsonOk({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
