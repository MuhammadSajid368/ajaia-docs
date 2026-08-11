import { requireCurrentUser } from "@/lib/auth";
import { jsonOk, toErrorResponse } from "@/lib/api/response";
import {
  createDocumentShare,
  listDocumentShares,
} from "@/lib/documents/sharing";
import { AppError } from "@/lib/errors/app-error";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const payload = await listDocumentShares(id, user.id);
    return jsonOk(payload);
  } catch (error) {
    return mapShareError(error);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      throw new AppError("VALIDATION", "Request body must be valid JSON");
    }

    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      throw new AppError("VALIDATION", "Request body must be a JSON object");
    }

    for (const key of Object.keys(body)) {
      if (key !== "userId") {
        throw new AppError(
          "VALIDATION",
          "Unexpected field. Only userId is allowed.",
        );
      }
    }

    const share = await createDocumentShare(id, user.id, body.userId);
    return jsonOk({ share }, { status: 201 });
  } catch (error) {
    return mapShareError(error);
  }
}

function mapShareError(error: unknown) {
  if (
    error instanceof AppError &&
    error.code === "FORBIDDEN"
  ) {
    return toErrorResponse(
      new AppError(
        "FORBIDDEN",
        "You don't have permission to manage sharing.",
      ),
    );
  }
  return toErrorResponse(error);
}
