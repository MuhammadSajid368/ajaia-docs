import { requireCurrentUser } from "@/lib/auth";
import { jsonOk, toErrorResponse } from "@/lib/api/response";
import { removeDocumentShare } from "@/lib/documents/sharing";
import { AppError } from "@/lib/errors/app-error";

type RouteContext = {
  params: Promise<{ id: string; userId: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await requireCurrentUser();
    const { id, userId } = await context.params;
    const result = await removeDocumentShare(id, user.id, userId);
    return jsonOk({ ok: true, ...result });
  } catch (error) {
    if (error instanceof AppError && error.code === "FORBIDDEN") {
      return toErrorResponse(
        new AppError(
          "FORBIDDEN",
          "You don't have permission to manage sharing.",
        ),
      );
    }
    return toErrorResponse(error);
  }
}
