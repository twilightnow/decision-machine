import "server-only";

type LogFields = {
  event?: string;
  context?: Record<string, unknown>;
  error?: unknown;
  [key: string]: unknown;
};

function formatError(error: unknown): unknown {
  if (error instanceof Error) {
    return { name: error.name, message: error.message };
  }
  return error;
}

function writeLog(level: "debug" | "info" | "warn" | "error", message: string, fields: LogFields = {}): void {
  const { error, context, event, ...rest } = fields;
  const payload: Record<string, unknown> = {
    ts: new Date().toISOString(),
    level,
    message,
    ...(event ? { event } : {}),
    ...(context ? { context } : {}),
    ...(error !== undefined ? { error: formatError(error) } : {}),
    ...rest,
  };
  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug(message: string, fields?: LogFields): void {
    if (process.env.NODE_ENV === "development") writeLog("debug", message, fields);
  },
  info(message: string, fields?: LogFields): void {
    writeLog("info", message, fields);
  },
  warn(message: string, fields?: LogFields): void {
    writeLog("warn", message, fields);
  },
  error(message: string, fields?: LogFields): void {
    writeLog("error", message, fields);
  },
};
