import { isAxiosError } from "axios";

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (isAxiosError(error)) {
    const data = error.response?.data;

    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }

    if (typeof data?.detail === "string" && data.detail.trim()) {
      return data.detail;
    }

    if (Array.isArray(data?.detail)) {
      const messages = (data.detail as unknown[])
        .map((item) =>
          typeof item === "object" &&
          item !== null &&
          "msg" in item &&
          typeof (item as { msg?: unknown }).msg === "string"
            ? (item as { msg: string }).msg
            : null,
        )
        .filter((msg): msg is string => Boolean(msg));

      if (messages.length > 0) {
        return messages.join(". ");
      }
    }

    if (!error.response) {
      return "Cannot reach the server. Please try again.";
    }
  }

  return fallback;
}
