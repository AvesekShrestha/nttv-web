import axios from "axios";

interface PydanticValidationItem {
  loc?: (string | number)[];
  msg?: string;
}

interface BackendErrorBody {
  code?: string;
  message?: string;
  error?: string;
  detail?: string | PydanticValidationItem[];
}

/** Returns the backend error code (e.g. "ALREADY_LOGGED_IN") when available. */
export function getErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError<BackendErrorBody>(error)) {
    return error.response?.data?.code;
  }
  return undefined;
}

export function getErrorStatus(error: unknown): number | undefined {
  if (axios.isAxiosError(error)) {
    return error.response?.status;
  }
  return undefined;
}

/**
 * Converts any error thrown by the API layer into a human-readable message.
 * Handles the three error shapes used across the microservices:
 *  - { code, message }           (authentication / ticket services)
 *  - { detail: "..." }           (FastAPI HTTPException, notification service)
 *  - { detail: [{ loc, msg }] }  (FastAPI request validation errors)
 */
export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (axios.isAxiosError<BackendErrorBody>(error)) {
    if (!error.response) {
      return "Unable to reach the server. Please check that the backend services are running.";
    }

    const data = error.response.data;

    if (data && typeof data === "object") {
      if (typeof data.message === "string" && data.message.trim()) {
        return data.message;
      }

      if (typeof data.detail === "string" && data.detail.trim()) {
        return data.detail;
      }

      if (Array.isArray(data.detail) && data.detail.length > 0) {
        return data.detail
          .map((item) => {
            const field = item.loc?.filter((p) => p !== "body" && p !== "query").join(".");
            return field ? `${field}: ${item.msg}` : item.msg;
          })
          .filter(Boolean)
          .join("; ");
      }
    }

    if (error.response.status === 403) return "You don't have permission to perform this action.";
    if (error.response.status === 404) return "The requested resource was not found.";
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
