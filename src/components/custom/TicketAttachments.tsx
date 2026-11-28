import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Paperclip, Upload } from "lucide-react";
import {
  ATTACHMENT_LIMITS,
  fetchAttachmentBlob,
  formatBytes,
  useAttachmentsQuery,
  useUploadAttachmentsMutation,
} from "@/api/attachment.api";
import { AttachmentPicker } from "@/components/custom/AttachmentPicker";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import { UserName } from "@/components/custom/EntityName";
import { formatDateTime } from "@/lib/ticket-ui";
import type { AttachmentResponseDTO } from "@/types/attachment.type";

const isImage = (a: AttachmentResponseDTO) => a.content_type.startsWith("image/");

/** Fetches an attachment with the auth token and exposes it as an object URL. */
function useAttachmentUrl(ticketId: string, attachment: AttachmentResponseDTO, enabled: boolean) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    fetchAttachmentBlob(ticketId, attachment.id)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [ticketId, attachment.id, enabled]);
  return url;
}

async function openAttachment(ticketId: string, a: AttachmentResponseDTO, download: boolean) {
  const blob = await fetchAttachmentBlob(ticketId, a.id);
  const url = URL.createObjectURL(blob);
  if (download) {
    const link = document.createElement("a");
    link.href = url;
    link.download = a.original_name;
    link.click();
  } else {
    window.open(url, "_blank", "noopener");
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function AttachmentCard({ ticketId, attachment }: { ticketId: string; attachment: AttachmentResponseDTO }) {
  const thumb = useAttachmentUrl(ticketId, attachment, isImage(attachment));
  const [busy, setBusy] = useState(false);
  const viewable = isImage(attachment) || attachment.content_type === "application/pdf";

  const run = async (download: boolean) => {
    setBusy(true);
    try {
      await openAttachment(ticketId, attachment, download);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="border border-line rounded bg-white overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={() => run(!viewable)}
        className="h-32 bg-slate-50 border-b border-line flex items-center justify-center overflow-hidden cursor-pointer"
        title={viewable ? "Open" : "Download"}
      >
        {isImage(attachment) ? (
          thumb ? (
            <img src={thumb} alt={attachment.original_name} className="h-full w-full object-cover" />
          ) : (
            <span className="h-full w-full bg-slate-100 animate-pulse" />
          )
        ) : (
          <FileText className="w-10 h-10 text-ntc-600" />
        )}
      </button>
      <div className="p-2.5 space-y-1.5">
        <p className="text-xs font-medium text-slate-800 truncate" title={attachment.original_name}>
          {attachment.original_name}
        </p>
        <p className="text-[11px] text-slate-500">
          {formatBytes(attachment.size_bytes)} · <UserName id={attachment.uploaded_by} />
        </p>
        <p className="text-[11px] text-slate-400">{formatDateTime(attachment.created_at)}</p>
        <div className="flex gap-1.5 pt-1">
          {viewable && (
            <button
              type="button"
              onClick={() => run(false)}
              disabled={busy}
              className="inline-flex items-center gap-1 h-7 px-2 rounded border border-slate-300 text-[11px] font-semibold text-ntc-700 hover:bg-ntc-50 cursor-pointer disabled:opacity-50"
            >
              <ExternalLink className="w-3 h-3" /> Open
            </button>
          )}
          <button
            type="button"
            onClick={() => run(true)}
            disabled={busy}
            className="inline-flex items-center gap-1 h-7 px-2 rounded border border-slate-300 text-[11px] font-semibold text-ntc-700 hover:bg-ntc-50 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3 h-3" /> Download
          </button>
        </div>
      </div>
    </li>
  );
}

interface TicketAttachmentsProps {
  ticketId: string;
  canUpload: boolean;
}

/** Attachments section on the ticket detail page: gallery + optional upload. */
export function TicketAttachments({ ticketId, canUpload }: TicketAttachmentsProps) {
  const { data: attachments = [], isLoading, error } = useAttachmentsQuery(ticketId);
  const upload = useUploadAttachmentsMutation();
  const [pending, setPending] = useState<File[]>([]);

  const submit = () => {
    upload.mutate({ ticketId, files: pending }, { onSuccess: () => setPending([]) });
  };

  return (
    <section className="bg-white border border-line rounded p-6 space-y-4">
      <div className="pb-3 border-b border-line flex items-center gap-2">
        <Paperclip className="w-4 h-4 text-ntc-600" />
        <h2 className="text-sm font-bold text-ntc-800">Attachments ({attachments.length})</h2>
      </div>

      <ErrorAlert error={error} fallback="Failed to load attachments." />

      {isLoading ? (
        <p className="text-xs text-slate-400">Loading attachments...</p>
      ) : attachments.length === 0 ? (
        <p className="text-xs text-slate-400">No attachments on this ticket.</p>
      ) : (
        <ul className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {attachments.map((a) => (
            <AttachmentCard key={a.id} ticketId={ticketId} attachment={a} />
          ))}
        </ul>
      )}

      {canUpload && (
        <div className="pt-3 border-t border-line space-y-3">
          <AttachmentPicker files={pending} onChange={setPending} maxFiles={ATTACHMENT_LIMITS.maxFilesPerUpload} disabled={upload.isPending} />
          <ErrorAlert error={upload.error} fallback="Upload failed." />
          {pending.length > 0 && (
            <button
              type="button"
              onClick={submit}
              disabled={upload.isPending}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded bg-ntc-700 hover:bg-ntc-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              {upload.isPending ? "Uploading..." : `Upload ${pending.length} file(s)`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default TicketAttachments;
