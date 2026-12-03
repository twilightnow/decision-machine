import "server-only";
import { NextResponse } from "next/server";
import { logger } from "@/lib/server/logger";

/**
 * Application validation error: message is safe to expose to the client (HTTP 400).
 */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppError";
  }
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    logger.warn("api.app_error", { event: "api.app_error", error });
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  logger.error("api.unhandled_error", { event: "api.unhandled_error", error });
  return NextResponse.json({ error: "Internal server error." }, { status: 500 });
}
