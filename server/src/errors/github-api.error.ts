
export type GitHubApiErrorType =
  | "NOT_FOUND"
  | "UNAUTHORIZED"
  | "RATE_LIMIT"
  | "FORBIDDEN"
  | "SERVER_ERROR"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "UNKNOWN";

interface GitHubApiErrorOptions {
  type: GitHubApiErrorType;
  status?: number;
  message: string;
  retryAfterSeconds?: number;
  resetAt?: Date;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getHeader(
  headers: unknown,
  name: string
): string | undefined {
  if (!isRecord(headers)) {
    return undefined;
  }

  const value = headers[name];

  return value === undefined ? undefined : String(value);
}

export class GitHubApiError extends Error {
  readonly type: GitHubApiErrorType;
  readonly status?: number;
  readonly retryAfterSeconds?: number;
  readonly resetAt?: Date;

  constructor(options: GitHubApiErrorOptions) {
    super(options.message);

    this.name = "GitHubApiError";
    this.type = options.type;
    this.status = options.status;
    this.retryAfterSeconds = options.retryAfterSeconds;
    this.resetAt = options.resetAt;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function classifyGitHubApiError(
  error: unknown
): GitHubApiError {
  if (error instanceof GitHubApiError) {
    return error;
  }

  if (!isRecord(error)) {
    return new GitHubApiError({
      type: "UNKNOWN",
      message: "An unexpected GitHub API error occurred."
    });
  }

  const status =
    typeof error.status === "number" ? error.status : undefined;

  const response = isRecord(error.response)
    ? error.response
    : undefined;

  const headers = response?.headers;
  const message =
    typeof error.message === "string" ? error.message : "";

  const normalizedMessage = message.toLowerCase();

  const remaining = getHeader(headers, "x-ratelimit-remaining");
  const reset = getHeader(headers, "x-ratelimit-reset");
  const retryAfter = getHeader(headers, "retry-after");

  const isRateLimit =
    status === 429 ||
    (status === 403 &&
      (remaining === "0" ||
        normalizedMessage.includes("rate limit exceeded") ||
        normalizedMessage.includes("secondary rate limit")));

  if (isRateLimit) {
    const resetTimestamp = reset ? Number(reset) : undefined;
    const retrySeconds = retryAfter
      ? Number(retryAfter)
      : undefined;

    return new GitHubApiError({
      type: "RATE_LIMIT",
      status,
      message: "GitHub API rate limit reached.",
      retryAfterSeconds:
        retrySeconds !== undefined && Number.isFinite(retrySeconds)
          ? retrySeconds
          : undefined,
      resetAt:
        resetTimestamp !== undefined && Number.isFinite(resetTimestamp)
          ? new Date(resetTimestamp * 1000)
          : undefined
    });
  }

  if (status === 404) {
    return new GitHubApiError({
      type: "NOT_FOUND",
      status,
      message: "GitHub resource not found."
    });
  }

  if (status === 401) {
    return new GitHubApiError({
      type: "UNAUTHORIZED",
      status,
      message: "GitHub authentication failed."
    });
  }

  if (status === 403) {
    return new GitHubApiError({
      type: "FORBIDDEN",
      status,
      message: "Access to the GitHub resource is forbidden."
    });
  }

  if (status !== undefined && status >= 500) {
    return new GitHubApiError({
      type: "SERVER_ERROR",
      status,
      message: "GitHub is temporarily unavailable."
    });
  }

  const errorName =
    typeof error.name === "string" ? error.name : "";

  if (
    errorName === "AbortError" ||
    errorName === "TimeoutError" ||
    normalizedMessage.includes("timeout")
  ) {
    return new GitHubApiError({
      type: "TIMEOUT",
      message: "The GitHub API request timed out."
    });
  }

  if (
    errorName === "RequestError" ||
    normalizedMessage.includes("fetch failed") ||
    normalizedMessage.includes("network")
  ) {
    return new GitHubApiError({
      type: "NETWORK_ERROR",
      message: "Unable to connect to the GitHub API."
    });
  }

  return new GitHubApiError({
    type: "UNKNOWN",
    status,
    message: "An unexpected GitHub API error occurred."
  });
}