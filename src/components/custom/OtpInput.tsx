import { forwardRef, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export const DEFAULT_OTP_LENGTH = 6;
export const DEFAULT_RESEND_AFTER_SECONDS = 30;
export const DEFAULT_OTP_EXPIRES_IN_SECONDS = 300;

export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function useOtpTimer(
  sentAt: number,
  expiresInSeconds = DEFAULT_OTP_EXPIRES_IN_SECONDS,
  resendAfterSeconds = DEFAULT_RESEND_AFTER_SECONDS,
) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!sentAt) return;

    const endMs = Math.max(expiresInSeconds, resendAfterSeconds) * 1000;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);

      if (current - sentAt >= endMs) {
        window.clearInterval(timer);
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [sentAt, expiresInSeconds, resendAfterSeconds]);

  const elapsed = sentAt ? Math.max(0, Math.floor((now - sentAt) / 1000)) : 0;
  const expiresLeft = Math.max(0, expiresInSeconds - elapsed);
  const resendWait = Math.max(0, resendAfterSeconds - elapsed);

  return {
    expiresLeft,
    resendWait,
    expired: sentAt > 0 && expiresLeft === 0,
    lowTime: expiresLeft <= 60,
  };
}

interface OtpInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  hasError?: boolean;
  autoFocus?: boolean;
  expiresInSeconds?: number;
  expiresLeft?: number;
  className?: string;
}

export const OtpInput = forwardRef<HTMLInputElement, OtpInputProps>(
  function OtpInput(
    {
      id = "otp-code",
      value,
      onChange,
      onComplete,
      length = DEFAULT_OTP_LENGTH,
      disabled = false,
      hasError = false,
      autoFocus = true,
      expiresInSeconds,
      expiresLeft,
      className,
    },
    forwardedRef,
  ) {
    const internalRef = useRef<HTMLInputElement>(null);
    const [focused, setFocused] = useState(autoFocus);

    const showTimer =
      expiresInSeconds !== undefined && expiresLeft !== undefined;
    const isExpired = showTimer && expiresLeft === 0;
    const isLowTime = showTimer && expiresLeft <= 60;
    const isDisabled = disabled || isExpired;

    const progressPercent =
      showTimer && expiresInSeconds > 0
        ? Math.max(0, Math.min(100, (expiresLeft / expiresInSeconds) * 100))
        : 0;

    const setRef = (node: HTMLInputElement | null) => {
      internalRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    const pinCaret = () => {
      const el = internalRef.current;
      if (el) {
        const end = el.value.length;
        el.setSelectionRange(end, end);
      }
    };

    const handleChange = (raw: string) => {
      const next = raw.replace(/\D/g, "").slice(0, length);
      onChange(next);
      if (next.length === length) {
        onComplete?.(next);
      }
    };

    return (
      <div
        className={cn(
          "rounded-xl border border-border bg-muted/40 p-4",
          className,
        )}
      >
        <div
          className="relative mx-auto w-full max-w-[340px]"
          onClick={() => internalRef.current?.focus()}
        >
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}
          >
            {Array.from({ length }, (_, index) => {
              const char = value[index];
              const active =
                focused &&
                !isDisabled &&
                index === Math.min(value.length, length - 1);

              return (
                <div
                  key={index}
                  aria-hidden="true"
                  className={cn(
                    "relative flex h-12 items-center justify-center rounded-lg border bg-background text-xl font-semibold tabular-nums text-foreground transition-all",
                    hasError
                      ? "border-destructive"
                      : active
                        ? "border-ring ring-2 ring-ring/30"
                        : char
                          ? "border-foreground/40"
                          : "border-input",
                    isDisabled && "opacity-60",
                  )}
                >
                  {char}
                  {active && !char && (
                    <span className="absolute h-5 w-px animate-pulse bg-foreground" />
                  )}
                </div>
              );
            })}
          </div>

          <input
            ref={setRef}
            id={id}
            type="text"
            autoFocus={autoFocus}
            inputMode="numeric"
            pattern="\d*"
            maxLength={length}
            autoComplete="one-time-code"
            aria-label={`${length}-digit verification code`}
            aria-invalid={hasError}
            value={value}
            disabled={isDisabled}
            onChange={(event) => handleChange(event.target.value)}
            onFocus={() => {
              setFocused(true);
              pinCaret();
            }}
            onBlur={() => setFocused(false)}
            onSelect={pinCaret}
            className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0"
          />
        </div>

        {showTimer && (
          <div className="mx-auto mt-4 max-w-[340px] space-y-1.5 text-xs tabular-nums">
            <div
              aria-hidden="true"
              className="h-1 overflow-hidden rounded-full bg-border"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-500",
                  isLowTime ? "bg-destructive" : "bg-primary",
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div
              className={cn(
                "flex justify-between",
                isLowTime ? "text-destructive" : "text-muted-foreground",
              )}
            >
              <span>{isExpired ? "Code expired" : "Code expires in"}</span>
              <span>{formatClock(expiresLeft)}</span>
            </div>
          </div>
        )}
      </div>
    );
  },
);
