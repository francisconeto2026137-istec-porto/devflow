
import { describe, it, expect } from "vitest";
import {
  GitHubApiError,
  classifyGitHubApiError
} from "../src/errors/github-api.error.js";

describe("classifyGitHubApiError", () => {
  it("preserves an existing GitHubApiError", () => {
    const original = new GitHubApiError({
      type: "NOT_FOUND",
      status: 404,
      message: "Repository not found."
    });

    const result = classifyGitHubApiError(original);

    expect(result).toBe(original);
  });

  it("classifies 404 errors", () => {
    const result = classifyGitHubApiError({
      status: 404,
      message: "Not Found"
    });

    expect(result.type).toBe("NOT_FOUND");
    expect(result.status).toBe(404);
    expect(result.message).toBe("GitHub resource not found.");
  });

  it("classifies authentication errors", () => {
    const result = classifyGitHubApiError({
      status: 401,
      message: "Bad credentials"
    });

    expect(result.type).toBe("UNAUTHORIZED");
    expect(result.status).toBe(401);
  });

  it("classifies forbidden errors", () => {
    const result = classifyGitHubApiError({
      status: 403,
      message: "Resource access forbidden",
      response: {
        headers: {
          "x-ratelimit-remaining": "10"
        }
      }
    });

    expect(result.type).toBe("FORBIDDEN");
    expect(result.status).toBe(403);
  });

  it("classifies rate limit errors with status 429", () => {
    const result = classifyGitHubApiError({
      status: 429,
      message: "Too many requests",
      response: {
        headers: {
          "retry-after": "60",
          "x-ratelimit-reset": "1800000000"
        }
      }
    });

    expect(result.type).toBe("RATE_LIMIT");
    expect(result.status).toBe(429);
    expect(result.retryAfterSeconds).toBe(60);
    expect(result.resetAt).toEqual(
      new Date(1800000000 * 1000)
    );
  });

  it("classifies secondary rate limit errors", () => {
    const result = classifyGitHubApiError({
      status: 403,
      message: "You have exceeded a secondary rate limit."
    });

    expect(result.type).toBe("RATE_LIMIT");
  });

  it("classifies primary rate limit errors using headers", () => {
    const result = classifyGitHubApiError({
      status: 403,
      message: "Forbidden",
      response: {
        headers: {
          "x-ratelimit-remaining": "0"
        }
      }
    });

    expect(result.type).toBe("RATE_LIMIT");
  });

  it("classifies GitHub server errors", () => {
    const result = classifyGitHubApiError({
      status: 503,
      message: "Service unavailable"
    });

    expect(result.type).toBe("SERVER_ERROR");
    expect(result.status).toBe(503);
  });

  it("classifies timeout errors", () => {
    const result = classifyGitHubApiError({
      name: "TimeoutError",
      message: "Request timed out"
    });

    expect(result.type).toBe("TIMEOUT");
  });

  it("classifies network errors", () => {
    const result = classifyGitHubApiError({
      name: "RequestError",
      message: "Connection failed"
    });

    expect(result.type).toBe("NETWORK_ERROR");
  });

  it("classifies unknown errors", () => {
    const result = classifyGitHubApiError({
      message: "Unexpected problem"
    });

    expect(result.type).toBe("UNKNOWN");
  });

  it("handles null and undefined errors", () => {
    expect(classifyGitHubApiError(null).type).toBe("UNKNOWN");
    expect(classifyGitHubApiError(undefined).type).toBe("UNKNOWN");
  });
});