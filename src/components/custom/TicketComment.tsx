"use client";

import { useState, type FormEvent } from "react";
import {
  MessageSquare,
  Send,
  Loader2,
  AlertCircle,
} from "lucide-react";

import {
  useTicketCommentQuery,
  useCreateTicketCommentMutation,
} from "@/api/ticket.api";
import { useUserDetailQuery } from "@/api/user.api";
import { useAuthStore } from "@/store/auth.store";
import { formatDateTime } from "@/lib/date.formater";
import { Button } from "@/components/ui/button";

interface TicketCommentItemProps {
  authorId: string;
  content: string;
  createdAt: string | null;
}

function TicketCommentItem({
  authorId,
  content,
  createdAt,
}: TicketCommentItemProps) {
  const { data: author } = useUserDetailQuery(authorId);

  const authorLabel = author?.username || author?.email || authorId;
  const initials = authorLabel.slice(0, 2).toUpperCase();

  return (
    <div className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
      <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
        {initials}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
            {authorLabel}
          </span>

          {createdAt && (
            <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
              {formatDateTime(createdAt)}
            </span>
          )}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap wrap-break-word leading-relaxed">
          {content}
        </p>
      </div>
    </div>
  );
}

interface TicketCommentsProps {
  ticketId: string;
  responsibleUserId?: string | null;
  canComment?: boolean;
}

export function TicketComments({
  ticketId,
  responsibleUserId,
  canComment,
}: TicketCommentsProps) {
  const currentUser = useAuthStore((state) => state.user);
  const [content, setContent] = useState("");

  const {
    data: comments = [],
    isLoading,
    isError,
  } = useTicketCommentQuery(ticketId);

  const createCommentMutation = useCreateTicketCommentMutation(ticketId);

  const allowComment =
    canComment ??
    Boolean(
      currentUser?.id &&
      responsibleUserId &&
      currentUser.id === responsibleUserId,
    );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || createCommentMutation.isPending) return;

    createCommentMutation.mutate(
      { content: trimmed },
      {
        onSuccess: () => {
          setContent("");
        },
      },
    );
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80">
      {/* Header */}
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="w-4 h-4 text-indigo-500 shrink-0" />
          <h2 className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
            Comments
          </h2>
        </div>

        <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
          {comments.length} {comments.length === 1 ? "comment" : "comments"}
        </span>
      </div>

      {/* Comment List */}
      <div className="p-4 sm:p-6">
        {isLoading ? (
          <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
            Loading comments...
          </div>
        ) : isError ? (
          <div className="py-6 flex items-center justify-center gap-2 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Failed to load comments.
          </div>
        ) : comments.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
            No comments on this ticket yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {comments.map((comment) => (
              <TicketCommentItem
                key={comment.id}
                authorId={comment.created_by}
                content={comment.content}
                createdAt={comment.created_at}
              />
            ))}
          </div>
        )}
      </div>

      {/* Composer — only when allowed */}
      {allowComment && (
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3">
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write a comment on this ticket..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors resize-none"
          />

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={!content.trim() || createCommentMutation.isPending}
              className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs h-8.5 px-3.5 rounded-lg shadow-xs cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {createCommentMutation.isPending ? "Posting..." : "Post Comment"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}


