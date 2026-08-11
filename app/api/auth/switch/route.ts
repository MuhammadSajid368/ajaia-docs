import {
  createDemoSession,
  isPlausibleUserId,
} from "@/lib/auth";
import { jsonOk, toErrorResponse } from "@/lib/api/response";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors/app-error";

type SwitchBody = {
  userId?: unknown;
};

export async function POST(request: Request) {
  try {
    let body: SwitchBody;

    try {
      body = (await request.json()) as SwitchBody;
    } catch {
      throw new AppError("VALIDATION", "Request body must be valid JSON");
    }

    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      throw new AppError("VALIDATION", "Request body must be a JSON object");
    }

    for (const key of Object.keys(body as Record<string, unknown>)) {
      if (key !== "userId") {
        throw new AppError(
          "VALIDATION",
          "Unexpected field. Only userId is allowed.",
        );
      }
    }

    const { userId } = body;

    if (userId === undefined || userId === null || userId === "") {
      throw new AppError("VALIDATION", "userId is required");
    }

    if (!isPlausibleUserId(userId)) {
      throw new AppError("VALIDATION", "userId is invalid");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
      },
    });

    if (!user) {
      throw new AppError("NOT_FOUND", "User not found", { status: 404 });
    }

    await createDemoSession(user.id);

    return jsonOk({ user });
  } catch (error) {
    return toErrorResponse(error);
  }
}
