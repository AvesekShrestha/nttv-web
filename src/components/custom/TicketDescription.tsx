"use client";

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
    <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-indigo-500 shrink-0" />

          <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 truncate">
            Ticket Description
          </h2>
        </div>

        <span className="text-[11px] font-mono px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
          {ticket.priority || "NORMAL"}
        </span>
      </div>

      {/* Title + Description */}
      <div className="p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 min-w-0">
            {ticket.title}
          </h3>

          {isResolved && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 shrink-0 ml-auto">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Resolved
            </span>
          )}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap wrap-break-word">
          {ticket.description || "No description provided."}
        </p>

        {/* Created / Resolved timestamps */}
        <p className="text-[11px] text-slate-400 dark:text-slate-500 pt-1">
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
            <Paperclip className="w-3.5 h-3.5 text-indigo-500" />

            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Attachments
            </h3>
          </div>

          <a
            href={attachmentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 rounded-md bg-indigo-50 dark:bg-indigo-500/10">
                <FileText className="w-4 h-4 text-indigo-500" />
              </div>

              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                {attachmentLabel}
              </span>
            </div>

            <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </a>
        </div>
      )}
    </section>
  );
}

