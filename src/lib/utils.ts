export { cn } from "cn";

export function getApiErrorMessage(
  err: unknown,
  fallback = "Something went wrong"
): string {
  const data = (err as any)?.response?.data;

  if (typeof data?.message === "string" && data.message.trim()) {
    return data.message;
  }

  const detail = data?.detail;

  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        if (typeof item === "string") return item;
        const field = Array.isArray(item?.loc)
          ? item.loc[item.loc.length - 1]
          : null;
        const msg = item?.msg || "Invalid value";
        return field && field !== "body" ? `${field}: ${msg}` : msg;
      })
      .join(", ");
  }

  if (detail && typeof detail === "object" && "msg" in detail) {
    return String((detail as { msg: unknown }).msg);
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return fallback;
}
