import crypto from 'node:crypto';

function getAccessSecret(): string {
  return (
    process.env.DEMO_ACCESS_SECRET ||
    process.env.RAZORPAY_KEY_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  );
}

export function verifyHmacSha256(payload: string, signature: string, secret: string): boolean {
  if (!payload || !signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyRazorpayPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  return verifyHmacSha256(`${orderId}|${paymentId}`, signature, secret);
}

export interface AccessTokenPayload {
  customerId: string;
  paymentId: string;
  exp: number; // unix timestamp in seconds
}

/**
 * Issues a signed, short-lived access token authorizing /api/video-access
 * to fetch a signed private video URL for a specific verified payment.
 */
export function signAccessToken(customerId: string, paymentId: string, ttlSeconds = 86400): string {
  const secret = getAccessSecret();
  if (!secret) throw new Error('Access token signing secret is not configured.');

  const payload: AccessTokenPayload = {
    customerId,
    paymentId,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${sig}`;
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  const secret = getAccessSecret();
  if (!token || !secret) return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const actualBuf = Buffer.from(sig, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, actualBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as AccessTokenPayload;
    if (!parsed.customerId || !parsed.paymentId || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hashOtpCode(email: string, code: string): string {
  const secret = getAccessSecret() || 'vp-fitness-otp-salt';
  return crypto
    .createHmac('sha256', secret)
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest('hex');
}

export function generateNumericOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

