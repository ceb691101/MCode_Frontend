import { apiGet, apiPost, ensureCsrfToken } from "./client";

export interface User {
  /** REP_ROLE_NEW.EPF_NO */
  userId: string;
  /** REP_ROLE_NEW.ROLENAME; may be empty */
  name: string | null;
  maskedMobile: string;
  sessionExpiresAt: string | null;
}

export interface OtpRequestResponse {
  challengeId: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  message: string;
}

/** Sends a login code to the mobile number on record for this NIC (the reply never shows the number). */
export function requestOtp(nic: string): Promise<OtpRequestResponse> {
  return apiPost<OtpRequestResponse>("/auth/otp/request", { nic });
}

export async function verifyOtp(challengeId: string, code: string): Promise<User> {
  const user = await apiPost<User>("/auth/otp/verify", { challengeId, code }, { allow401: true });
  // The server replaces the CSRF token at login; fetch the new one now.
  await ensureCsrfToken(true);
  return user;
}

export function fetchCurrentUser(): Promise<User> {
  return apiGet<User>("/auth/me", { allow401: true });
}

export function logout(): Promise<void> {
  return apiPost<void>("/auth/logout");
}
