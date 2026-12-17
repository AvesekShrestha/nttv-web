import { getApiErrorMessage } from "@/lib/utils";

export const OTP_TTL_SECONDS = 5 * 60; // Matches backend 5-minute expiry
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 3;

interface OtpSessionState {
  expiresAt: number;
  resendAvailableAt: number;
  attempts: number;
}

const storageKey = (email: string) =>
  `ntc_otp_state:${email.trim().toLowerCase()}`;

export function getOtpSession(email: string): OtpSessionState | null {
  if (!email.trim()) return null;
  try {
    const raw = sessionStorage.getItem(storageKey(email));
    return raw ? (JSON.parse(raw) as OtpSessionState) : null;
  } catch {
    return null;
  }
}

export function startOtpSession(email: string): OtpSessionState {
  const now = Date.now();
  const state: OtpSessionState = {
    expiresAt: now + OTP_TTL_SECONDS * 1000,
    resendAvailableAt: now + OTP_RESEND_COOLDOWN_SECONDS * 1000,
    attempts: 0,
  };
  try {
    sessionStorage.setItem(storageKey(email), JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
  return state;
}

export function recordOtpAttempt(email: string): OtpSessionState | null {
  const current = getOtpSession(email);
  if (!current) return null;
  const updated: OtpSessionState = {
    ...current,
    attempts: current.attempts + 1,
  };
  try {
    sessionStorage.setItem(storageKey(email), JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearOtpSession(email: string): void {
  if (!email.trim()) return;
  try {
    sessionStorage.removeItem(storageKey(email));
  } catch {
    // Ignore storage errors
  }
}

export function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function getFriendlyOtpError(
  error: unknown,
  email: string
): { message: string; reason: "wrong" | "expired" | "locked" | "other" } {
  const session = getOtpSession(email);
  const now = Date.now();

  // Extract the exact message from backend (handles { message }, { detail: string }, and FastAPI 422 arrays)
  const rawMessage = getApiErrorMessage(error, "");
  const lower = rawMessage.toLowerCase();

  // Case 1: Backend says "Invalid OTP" -> increment local attempt count
  if (lower.includes("invalid otp")) {
    const updated = recordOtpAttempt(email);
    const attemptsUsed = updated?.attempts ?? 1;
    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - attemptsUsed);

    if (remaining === 0) {
      return {
        message:
          "Too many incorrect attempts (3/3). This code is now locked — please request a new code.",
        reason: "locked",
      };
    }

    return {
      message: `Incorrect verification code. ${remaining} attempt${
        remaining === 1 ? "" : "s"
      } remaining.`,
      reason: "wrong",
    };
  }

  // Case 2: Backend says "OTP is expired or no longer usable"
  if (lower.includes("expired") || lower.includes("no longer usable")) {
    if (session && session.attempts >= OTP_MAX_ATTEMPTS) {
      return {
        message:
          "Too many failed attempts (3/3). Please request a new verification code.",
        reason: "locked",
      };
    }

    return {
      message:
        "Your verification code has expired (codes are valid for 5 minutes). Request a new code below.",
      reason: "expired",
    };
  }

  // Case 3: No OTP requested yet
  if (lower.includes("otp not found")) {
    return {
      message:
        "No active verification code found. Click 'Send Verification Code' to receive a new one.",
      reason: "expired",
    };
  }

  if (session && session.expiresAt <= now) {
    return {
      message: "Your verification code has expired. Please request a new code.",
      reason: "expired",
    };
  }

  return {
    message: rawMessage || "Verification failed. Please try again.",
    reason: "other",
  };
}
