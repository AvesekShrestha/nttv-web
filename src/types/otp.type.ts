export interface OtpSession {
  expiresAt: number;
  resendAvailableAt: number;
  attempts: number;
}
