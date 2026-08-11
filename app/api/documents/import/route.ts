import { requireCurrentUser } from "@/lib/auth";
import { jsonOk, toErrorResponse } from "@/lib/api/response";
import { importDocumentFromFile } from "@/lib/documents/import";
import { AppError } from "@/lib/errors/app-error";
import { validateImportFile } from "@/lib/validation/file";

export async function POST(request: Request) {
  try {
    const user = await requireCurrentUser();

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new AppError(
        "VALIDATION",
        "Request must be multipart/form-data with a file field",
      );
    }

    const fileEntry = formData.get("file");
    if (!fileEntry || typeof fileEntry === "string") {
      throw new AppError("VALIDATION", "A file is required");
    }

    const file = fileEntry as File;
    validateImportFile(file);

    const document = await importDocumentFromFile(user.id, file);
    return jsonOk({ document }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
