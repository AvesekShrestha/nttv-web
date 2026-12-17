function getGatewayBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_API_GATEWAY_URL;

  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, "");
  }

  const host =
    typeof window !== "undefined"
      ? window.location.hostname
      : "localhost";

  return `http://${host}:8080`;
}

export function resolveAttachmentUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();

  if (!trimmed) return "";

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  let cleanPath = trimmed.replace(/^file:\/+/i, "/");

  const normalizedPath = cleanPath.toLowerCase();

  const staticIdx = normalizedPath.indexOf("/static/");
  const uploadsIdx = normalizedPath.indexOf("/uploads/");

  if (staticIdx !== -1) {
    cleanPath = cleanPath.slice(staticIdx);
  } else if (uploadsIdx !== -1) {
    cleanPath = `/static${cleanPath.slice(uploadsIdx)}`;
  } else if (!cleanPath.startsWith("/")) {
    cleanPath = `/${cleanPath}`;
  }

  return `${getGatewayBaseUrl()}${cleanPath}`;
}

export function getAttachmentLabel(url: string): string {
  try {
    const pathname = new URL(url, getGatewayBaseUrl()).pathname;

    const rawName = pathname.split("/").filter(Boolean).pop();

    return rawName
      ? decodeURIComponent(rawName)
      : "View Attachment";
  } catch {
    return "View Attachment";
  }
}
