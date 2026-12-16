import "server-only";

import { randomInt, timingSafeEqual } from "node:crypto";

/**
 * OTP service.
 *
 * Today it uses a mock SMS provider that prints the code to the server console.
 * To use a real provider (e.g. Twilio, a local Pakistani SMS gateway), implement
 * `SmsProvider` and return it from `getSmsProvider()`. Nothing else needs to change.
 *
 * Codes are kept in memory, which is fine for local development. For production
 * (multiple server instances / serverless), move `store` to Redis or the database.
 */

export interface SmsProvider {
  send(to: string, message: string): Promise<void>;
}

class ConsoleSmsProvider implements SmsProvider {
  async send(to: string, message: string): Promise<void> {
    console.log(`\n📱 [MOCK SMS] To: ${to}\n   ${message}\n`);
  }
}

function getSmsProvider(): SmsProvider {
  return new ConsoleSmsProvider();
}

const OTP_LENGTH = 6;
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000; // 1 minute

type OtpRecord = {
  code: string;
  expiresAt: number;
  attempts: number;
  sentAt: number;
};

// Survive hot reloads in development, like the Prisma singleton.
const globalForOtp = globalThis as unknown as { otpStore?: Map<string, OtpRecord> };
const store = globalForOtp.otpStore ?? new Map<string, OtpRecord>();
globalForOtp.otpStore = store;

export function generateOtp(): string {
  return randomInt(0, 10 ** OTP_LENGTH).toString().padStart(OTP_LENGTH, "0");
}

export type SendOtpResult =
  | { ok: true; expiresAt: Date }
  | { ok: false; error: string; retryAfterSeconds: number };

/** Generates a new code for `phone`, stores it and sends it via the SMS provider. */
export async function sendOtp(phone: string): Promise<SendOtpResult> {
  const now = Date.now();
  const existing = store.get(phone);

  if (existing && now - existing.sentAt < RESEND_COOLDOWN_MS) {
    const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.sentAt)) / 1000);
    return {
      ok: false,
      error: `Please wait ${retryAfterSeconds}s before requesting a new code.`,
      retryAfterSeconds,
    };
  }

  const code = generateOtp();
  const expiresAt = now + OTP_TTL_MS;
  store.set(phone, { code, expiresAt, attempts: 0, sentAt: now });

  await getSmsProvider().send(
    phone,
    `Your verification code is ${code}. It expires in ${OTP_TTL_MS / 60000} minutes.`,
  );

  return { ok: true, expiresAt: new Date(expiresAt) };
}

export type VerifyOtpResult = { ok: true } | { ok: false; error: string };

/** Checks `code` for `phone`. A code can be used only once. */
export function verifyOtp(phone: string, code: string): VerifyOtpResult {
  const record = store.get(phone);

  if (!record) {
    return { ok: false, error: "No code was requested for this number." };
  }

  if (Date.now() > record.expiresAt) {
    store.delete(phone);
    return { ok: false, error: "This code has expired. Please request a new one." };
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    store.delete(phone);
    return { ok: false, error: "Too many incorrect attempts. Please request a new code." };
  }

  const expected = Buffer.from(record.code);
  const received = Buffer.from(code.trim());
  const matches = expected.length === received.length && timingSafeEqual(expected, received);

  if (!matches) {
    record.attempts += 1;
    return { ok: false, error: "Incorrect code. Please try again." };
  }

  store.delete(phone);
  return { ok: true };
}
