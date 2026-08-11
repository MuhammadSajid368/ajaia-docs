import { requireCurrentUser } from "@/lib/auth";
import { jsonOk, toErrorResponse } from "@/lib/api/response";
import { createDocument, listAccessibleDocuments } from "@/lib/documents";
import { AppError } from "@/lib/errors/app-error";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const documents = await listAccessibleDocuments(user.id);
    return jsonOk(documents);
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireCurrentUser();

    let body: { title?: unknown } = {};
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      try {
        const raw = await request.json();
        if (raw !== null && typeof raw === "object" && !Array.isArray(raw)) {
          body = raw as { title?: unknown };
        } else {
          throw new AppError("VALIDATION", "Request body must be a JSON object");
        }
      } catch (error) {
        if (error instanceof AppError) throw error;
        throw new AppError("VALIDATION", "Request body must be valid JSON");
      }

      for (const key of Object.keys(body as Record<string, unknown>)) {
        if (key !== "title") {
          throw new AppError(
            "VALIDATION",
            "Unexpected field. Only title is allowed (owner is set from session).",
          );
        }
      }
    }

    // ownerId is always taken from the session — never from the request body.
    const document = await createDocument(user.id, { title: body.title });
    return jsonOk({ document }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
