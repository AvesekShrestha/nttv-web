import {
  FileText,
  Paperclip,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

import type { TicketResponseDTO } from "@/types/ticket.type";

import { formatDateTime } from "@/lib/date.formater";

import {
  resolveAttachmentUrl,
  getAttachmentLabel,
} from "@/lib/attachment";

interface TicketDescriptionProps {
  ticket: TicketResponseDTO;
}

export function TicketDescription({ ticket }: TicketDescriptionProps) {
  const isResolved = Boolean(ticket.resolved_at);

  const attachmentUrl = ticket.attachment_url
    ? resolveAttachmentUrl(ticket.attachment_url)
    : null;

  const attachmentLabel = attachmentUrl
    ? getAttachmentLabel(attachmentUrl)
    : null;

  return (
    <section className="bg-card text-card-foreground border border-border rounded-xl shadow-xs divide-y divide-border">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-primary shrink-0" />

          <h2 className="text-[13px] font-semibold text-foreground truncate">
            Ticket Description
          </h2>
        </div>

        <span className="text-[11px] font-mono px-2 py-1 rounded bg-muted text-muted-foreground shrink-0">
          {ticket.priority || "NORMAL"}
        </span>
      </div>

      {/* Title + Description */}
      <div className="p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h3 className="text-sm font-semibold text-foreground min-w-0">
            {ticket.title}
          </h3>

          {isResolved && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border border-success/20 bg-success/10 text-success shrink-0 ml-auto">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Resolved
            </span>
          )}
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap wrap-break-word">
          {ticket.description || "No description provided."}
        </p>

        {/* Created / Resolved timestamps */}
        <p className="text-[11px] text-muted-foreground pt-1">
          Created {formatDateTime(ticket.created_at)}
          {isResolved && ticket.resolved_at
            ? ` · Resolved ${formatDateTime(ticket.resolved_at)}`
            : ""}
        </p>
      </div>

      {/* Attachments */}
      {attachmentUrl && (
        <div className="px-4 sm:px-6 py-4 space-y-3">
          <div className="flex items-center gap-2">
            <Paperclip className="w-3.5 h-3.5 text-primary" />

            <h3 className="text-xs font-semibold text-foreground">
              Attachments
            </h3>
          </div>

          <a
            href={attachmentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-md bg-primary/10 ring-1 ring-primary/20">
                <FileText className="w-4 h-4 text-primary" />
              </div>

              <span className="text-xs font-medium text-foreground truncate">
                {attachmentLabel}
              </span>
            </div>

            <ExternalLink className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          </a>
        </div>
      )}
    </section>
  );
}
