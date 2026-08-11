import { NextResponse } from "next/server";

import { isAppError, type AppError } from "@/lib/errors/app-error";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  const status = init?.status ?? 200;
  return NextResponse.json(data, { ...init, status });
}

export function jsonError(error: AppError) {
  return NextResponse.json(
    {
      error: {
        code: error.code,
        message: error.message,
      },
    },
    { status: error.status },
  );
}

export function toErrorResponse(error: unknown) {
  if (isAppError(error)) {
    return jsonError(error);
  }

  console.error(error);
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL",
        message: "Something went wrong",
      },
    },
    { status: 500 },
  );
}
