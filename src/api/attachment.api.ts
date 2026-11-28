import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import type { AttachmentResponseDTO } from "@/types/attachment.type";

/** Limits mirrored from the ticket service (validated again on the server). */
export const ATTACHMENT_LIMITS = {
  maxFileBytes: 10 * 1024 * 1024,
  maxFilesPerUpload: 5,
  accept: "image/png,image/jpeg,image/gif,image/webp,application/pdf,text/plain,.txt,.log",
  extensions: ["png", "jpg", "jpeg", "gif", "webp", "pdf", "txt", "log"],
};

export const attachmentsKey = (ticketId: string) => ["ticket-attachments", ticketId] as const;

export const fetchAttachments = async (ticketId: string): Promise<AttachmentResponseDTO[]> => {
  const response = await api.get<AttachmentResponseDTO[]>(`/ticket/${ticketId}/attachments`);
  return response.data;
};

export const uploadAttachments = async (ticketId: string, files: File[]): Promise<AttachmentResponseDTO[]> => {
  const form = new FormData();
  files.forEach((file) => form.append("files", file, file.name));
  // Explicit multipart type: the shared client defaults to JSON, which would serialise the FormData.
  const response = await api.post<AttachmentResponseDTO[]>(`/ticket/${ticketId}/attachments`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};

/** Downloads an attachment as a Blob (the endpoint needs the bearer token, so plain <img src> can't be used). */
export const fetchAttachmentBlob = async (ticketId: string, attachmentId: string): Promise<Blob> => {
  const response = await api.get<Blob>(`/ticket/${ticketId}/attachments/${attachmentId}`, { responseType: "blob" });
  return response.data;
};

export const useAttachmentsQuery = (ticketId: string) =>
  useQuery({
    queryKey: attachmentsKey(ticketId),
    queryFn: () => fetchAttachments(ticketId),
    enabled: !!ticketId,
  });

export const useUploadAttachmentsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, files }: { ticketId: string; files: File[] }) => uploadAttachments(ticketId, files),
    onSuccess: (_, { ticketId }) => queryClient.invalidateQueries({ queryKey: attachmentsKey(ticketId) }),
  });
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Client-side check before upload; returns an error message or null. */
export function validateAttachment(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ATTACHMENT_LIMITS.extensions.includes(ext)) {
    return `"${file.name}" is not a supported file type. Use PNG, JPG, GIF, WebP, PDF or TXT.`;
  }
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > ATTACHMENT_LIMITS.maxFileBytes) return `"${file.name}" is larger than 10 MB.`;
  return null;
}
