import { encodeId } from '@/utils/encode';

type RequestKind = 'permit' | 'leave' | 'businessTrip';

/* ===============================
 * Base URL resolver (BEST PRACTICE)
 * =============================== */
export function getBaseUrl(): string {
  // Browser (user buka PDF / QR scan)
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }

  // SSR / build / server
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL;
  }

  // Fallback terakhir (hindari null)
  return '';
}

/* ===============================
 * 1. Request (Employee)
 * =============================== */
export function buildRequestVerifyUrl(kind: RequestKind, requestId?: string): string | null {
  if (!requestId) return null;

  const base = getBaseUrl();
  if (!base) return null;

  const token = encodeId(requestId);
  return `${base}/check-approval/${token}`;
}

/* ===============================
 * 2. Approval (Manager / HR)
 * =============================== */
export function buildApprovalVerifyUrl(kind: RequestKind, approvalId?: string): string | null {
  if (!approvalId) return null;

  const base = getBaseUrl();
  if (!base) return null;

  const token = encodeId(approvalId);
  return `${base}/check-approval/${token}`;
}

/* ===============================
 * 3. QR Image Generator (optional)
 * =============================== */
export function buildQrImageUrl(targetUrl?: string, size: number = 120): string | null {
  if (!targetUrl) return null;

  const encoded = encodeURIComponent(targetUrl);
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}`;
}
