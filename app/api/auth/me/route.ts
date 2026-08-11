import { requireCurrentUser } from "@/lib/auth";
import { jsonOk, toErrorResponse } from "@/lib/api/response";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    return jsonOk({ user });
  } catch (error) {
    return toErrorResponse(error);
  }
}
