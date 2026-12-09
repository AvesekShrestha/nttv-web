import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Mail, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { sendEmailOtp, verifyEmailOtp, errorDetail } from "@/api/profile.api";

const OTP_LENGTH = 6;
const RESEND_AFTER = 30;
// Used when the backend doesn't return expires_in (seconds).
const DEFAULT_EXPIRES_IN = 300;

// Shared theme classes (same palette as CreateTicketPage: slate surfaces, indigo accent).
const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const panelClass =
  "rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/50";
const labelClass =
  "block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400";
const accentButton = "bg-indigo-600 text-white hover:bg-indigo-700";

const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

type Sent = { at: number; seconds: number };

function ErrorBox({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export default function EmailVerification({
  email,
  verified,
}: {
  email: string;
  verified: boolean;
}) {
  const [sent, setSent] = useState<Sent | null>(null);
  const send = useMutation({
    mutationFn: () => sendEmailOtp(email),
    onSuccess: () => setSent({ at: Date.now(), seconds: DEFAULT_EXPIRES_IN }),
  });

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Mail className="size-4" />
          </span>
          <div className="min-w-0 space-y-1">
            <p className={labelClass}>Email</p>
            <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
              {email}
            </p>
          </div>
        </div>

        {verified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <Check className="size-3.5" /> Verified
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
            Not verified
          </span>
        )}
      </div>

      {!verified && !sent && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="text-sm text-slate-500">
            Verify your email.
          </p>
          <Button
            type="button"
            className={accentButton}
            disabled={send.isPending}
            onClick={() => send.mutate()}
          >
            <Send className="mr-2 size-4" />
            {send.isPending ? "Sending code…" : "Verify email"}
          </Button>
        </div>
      )}

      {send.isError && (
        <div className="mt-4">
          <ErrorBox>
            {errorDetail(send.error) ??
              (send.error as Error)?.message ??
              "Couldn't send the code. Please try again."}
          </ErrorBox>
        </div>
      )}

      {!verified && sent && (
        <div className="mt-4 border-t border-slate-200 pt-5 dark:border-slate-800">
          <CodeForm
            key={sent.at}
            email={email}
            sent={sent}
            sending={send.isPending}
            onResend={() => send.mutate()}
            onCancel={() => setSent(null)}
            onVerified={() => setSent(null)}
          />
        </div>
      )}
    </section>
  );
}

function CodeForm({
  email,
  sent,
  sending,
  onResend,
  onCancel,
  onVerified,
}: {
  email: string;
  sent: Sent;
  sending: boolean;
  onResend: () => void;
  onCancel: () => void;
  onVerified: () => void;
}) {
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(true);
  const [now, setNow] = useState(sent.at);
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  // Synchronous lock: blocks a second submit even if it fires before React re-renders.
  // Released only if the request fails.
  const submitting = useRef(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const verify = useMutation({
    mutationFn: (otp: string) => verifyEmailOtp(email, otp),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      onVerified();
    },
    onError: () => {
      submitting.current = false;
      inputRef.current?.focus();
    },
  });

  const gone = Math.max(0, Math.floor((now - sent.at) / 1000));
  const left = Math.max(0, sent.seconds - gone);
  const wait = Math.max(0, RESEND_AFTER - gone);
  const expired = left === 0;
  const locked = verify.isPending || verify.isSuccess;
  const hasError = verify.isError;
  const lowTime = left <= 60;

  const run = (value: string) => {
    if (submitting.current || locked || expired) return;
    if (value.length !== OTP_LENGTH) return;
    submitting.current = true;
    verify.mutate(value);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(code);
  };

  const onChange = (raw: string) => {
    const next = raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
    setCode(next);
    if (verify.isError) verify.reset();
    // Auto-submit as soon as the last digit is in (typed, pasted or autofilled).
    if (next.length === OTP_LENGTH) run(next);
  };

  // Keep the caret at the end so the highlighted box matches the next digit.
  const pinCaret = () => {
    const el = inputRef.current;
    if (el) el.setSelectionRange(code.length, code.length);
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="space-y-1">
        <label htmlFor="otp" className={labelClass}>
          Verification code
        </label>
        <p className="text-sm text-slate-500">
          We sent a 6-digit code to{" "}
          <span className="font-medium text-slate-900 dark:text-slate-100">{email}</span>.
        </p>
      </div>

      <div className={panelClass}>
        <div
          className="relative mx-auto w-full max-w-[340px]"
          onClick={() => inputRef.current?.focus()}
        >
          <div className="grid grid-cols-6 gap-2">
            {Array.from({ length: OTP_LENGTH }, (_, i) => {
              const char = code[i];
              const active =
                focused &&
                !locked &&
                !expired &&
                i === Math.min(code.length, OTP_LENGTH - 1);
              const border = hasError
                ? "border-rose-500"
                : active
                  ? "border-indigo-500 ring-2 ring-indigo-500/30"
                  : char
                    ? "border-slate-400 dark:border-slate-500"
                    : "border-slate-200 dark:border-slate-700";
              return (
                <div
                  key={i}
                  aria-hidden
                  className={`relative flex h-12 items-center justify-center rounded-lg border bg-white text-xl font-semibold tabular-nums text-slate-900 transition-all dark:bg-slate-900 dark:text-slate-100 ${border} ${
                    expired || locked ? "opacity-60" : ""
                  }`}
                >
                  {char}
                  {active && !char && (
                    <span className="absolute h-5 w-px animate-pulse bg-slate-900 dark:bg-slate-100" />
                  )}
                </div>
              );
            })}
          </div>

          <input
            ref={inputRef}
            id="otp"
            autoFocus
            inputMode="numeric"
            pattern="\d*"
            maxLength={OTP_LENGTH}
            autoComplete="one-time-code"
            aria-label="6-digit verification code"
            aria-invalid={hasError}
            value={code}
            disabled={expired || locked}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => {
              setFocused(true);
              pinCaret();
            }}
            onBlur={() => setFocused(false)}
            onSelect={pinCaret}
            className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0"
          />
        </div>

        <div className="mx-auto mt-4 max-w-[340px] space-y-1.5 text-xs tabular-nums">
          <div
            aria-hidden
            className="h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-500 ${
                lowTime ? "bg-rose-500" : "bg-indigo-600"
              }`}
              style={{ width: `${(left / sent.seconds) * 100}%` }}
            />
          </div>
          <div
            className={`flex justify-between ${
              lowTime ? "text-rose-600 dark:text-rose-400" : "text-slate-500"
            }`}
          >
            <span>{expired ? "Code expired" : "Code expires in"}</span>
            <span>{clock(left)}</span>
          </div>
        </div>
      </div>

      {hasError && (
        <ErrorBox>
          {errorDetail(verify.error) ?? "That code didn't work. Check the email and try again."}
        </ErrorBox>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!expired && (
          <Button
            type="submit"
            className={accentButton}
            disabled={code.length < OTP_LENGTH || locked}
          >
            {verify.isPending ? "Checking…" : "Confirm"}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          disabled={sending || locked || (!expired && wait > 0)}
          onClick={onResend}
        >
          {!expired && wait > 0 ? `Resend in ${clock(wait)}` : "Resend code"}
        </Button>
        <Button type="button" variant="ghost" disabled={locked} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
