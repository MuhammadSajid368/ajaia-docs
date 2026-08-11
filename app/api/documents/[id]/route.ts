import { requireCurrentUser } from "@/lib/auth";
import { jsonOk, toErrorResponse } from "@/lib/api/response";
import { getDocumentById, updateDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors/app-error";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const ALLOWED_PATCH_KEYS = new Set(["title", "content"]);

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id } = await context.params;
    const document = await getDocumentById(id, user.id);
    return jsonOk({ document });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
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
      if (!ALLOWED_PATCH_KEYS.has(key)) {
        throw new AppError(
          "VALIDATION",
          `Unexpected field: ${key}. Only title and content are allowed.`,
        );
      }
    }

    const document = await updateDocument(id, user.id, {
      title: body.title,
      content: body.content,
    });

    return jsonOk({ document });
  } catch (error) {
    return toErrorResponse(error);
  }
}
