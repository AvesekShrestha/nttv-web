import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Mail, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ErrorAlert } from "@/components/custom/ErrorAlert";
import {
  DEFAULT_OTP_EXPIRES_IN_SECONDS,
  DEFAULT_OTP_LENGTH,
  DEFAULT_RESEND_AFTER_SECONDS,
  formatClock,
  OtpInput,
  useOtpTimer,
} from "@/components/custom/OtpInput";
import { sendEmailOtp, verifyEmailOtp, errorDetail } from "@/api/profile.api";

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass =
  "block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400";
const accentButton = "bg-indigo-600 text-white hover:bg-indigo-700";

type Sent = { at: number; seconds: number };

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
    onSuccess: () =>
      setSent({ at: Date.now(), seconds: DEFAULT_OTP_EXPIRES_IN_SECONDS }),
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
          <p className="text-sm text-slate-500">Verify your email.</p>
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
        <ErrorAlert className="mt-4 text-sm">
          {errorDetail(send.error) ??
            (send.error as Error)?.message ??
            "Couldn't send the code. Please try again."}
        </ErrorAlert>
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
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);

  const { expiresLeft, resendWait, expired } = useOtpTimer(
    sent.at,
    sent.seconds,
    DEFAULT_RESEND_AFTER_SECONDS,
  );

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

  const locked = verify.isPending || verify.isSuccess;

  const run = (value: string) => {
    if (submitting.current || locked || expired) return;
    if (value.length !== DEFAULT_OTP_LENGTH) return;
    submitting.current = true;
    verify.mutate(value);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(code);
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="space-y-1">
        <label htmlFor="otp" className={labelClass}>
          Verification code
        </label>
        <p className="text-sm text-slate-500">
          We sent a {DEFAULT_OTP_LENGTH}-digit code to{" "}
          <span className="font-medium text-slate-900 dark:text-slate-100">
            {email}
          </span>
          .
        </p>
      </div>

      <OtpInput
        ref={inputRef}
        id="otp"
        value={code}
        disabled={locked}
        hasError={verify.isError}
        expiresInSeconds={sent.seconds}
        expiresLeft={expiresLeft}
        onChange={(next) => {
          setCode(next);
          if (verify.isError) verify.reset();
        }}
        onComplete={run}
      />

      {verify.isError && (
        <ErrorAlert className="text-sm">
          {errorDetail(verify.error) ??
            "That code didn't work. Check the email and try again."}
        </ErrorAlert>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!expired && (
          <Button
            type="submit"
            className={accentButton}
            disabled={code.length < DEFAULT_OTP_LENGTH || locked}
          >
            {verify.isPending ? "Checking…" : "Confirm"}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          disabled={sending || locked || (!expired && resendWait > 0)}
          onClick={onResend}
        >
          {!expired && resendWait > 0
            ? `Resend in ${formatClock(resendWait)}`
            : "Resend code"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={locked}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
