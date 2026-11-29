export const SESSION_COOKIE_NAME = 'mini_hris_session' as const;
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

const DEV_FALLBACK_SECRET =
  'dev-only-mini-hris-secret-change-in-production-32chars';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface SessionTokenPayload {
  sub: string;
  employeeCode: string;
  role: 'EMPLOYEE' | 'ADMIN';
  name: string;
  iat: number;
  exp: number;
}

function getSigningSecret(): string | null {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured && configured.length > 0) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  return DEV_FALLBACK_SECRET;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) {
    return null;
  }
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (base64.length % 4)) % 4;
  const padded = base64 + '='.repeat(padLength);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const secretBytes = encoder.encode(secret);
  return globalThis.crypto.subtle.importKey(
    'raw',
    toArrayBuffer(secretBytes),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function signSessionToken(
  payload: Omit<SessionTokenPayload, 'iat' | 'exp'>,
  ttlSeconds: number = SESSION_TTL_SECONDS
): Promise<string> {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error('AUTH_SECRET wajib disetel pada mode production.');
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const fullPayload: SessionTokenPayload = {
    sub: payload.sub,
    employeeCode: payload.employeeCode,
    role: payload.role,
    name: payload.name,
    iat: nowSeconds,
    exp: nowSeconds + ttlSeconds,
  };

  const encodedHeader = bytesToBase64Url(
    encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  );
  const encodedPayload = bytesToBase64Url(
    encoder.encode(JSON.stringify(fullPayload))
  );
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const key = await importHmacKey(secret);
  const signatureBuffer = await globalThis.crypto.subtle.sign(
    'HMAC',
    key,
    toArrayBuffer(encoder.encode(signingInput))
  );
  const encodedSignature = bytesToBase64Url(new Uint8Array(signatureBuffer));

  return `${signingInput}.${encodedSignature}`;
}

export async function verifySessionToken(
  token: string
): Promise<SessionTokenPayload | null> {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const secret = getSigningSecret();
  if (!secret) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  if (!encodedHeader || !encodedPayload || !encodedSignature) {
    return null;
  }

  const headerBytes = base64UrlToBytes(encodedHeader);
  const payloadBytes = base64UrlToBytes(encodedPayload);
  const providedSigBytes = base64UrlToBytes(encodedSignature);
  if (!headerBytes || !payloadBytes || !providedSigBytes) {
    return null;
  }

  try {
    const header = JSON.parse(decoder.decode(headerBytes)) as {
      alg?: unknown;
      typ?: unknown;
    };
    if (header.alg !== 'HS256' || header.typ !== 'JWT') {
      return null;
    }

    const key = await importHmacKey(secret);
    const signingInput = `${encodedHeader}.${encodedPayload}`;
    const expectedSigBuffer = await globalThis.crypto.subtle.sign(
      'HMAC',
      key,
      toArrayBuffer(encoder.encode(signingInput))
    );
    const expectedSigBytes = new Uint8Array(expectedSigBuffer);

    if (!constantTimeEqual(providedSigBytes, expectedSigBytes)) {
      return null;
    }

    const parsed = JSON.parse(
      decoder.decode(payloadBytes)
    ) as Partial<SessionTokenPayload>;

    if (
      typeof parsed.sub !== 'string' ||
      parsed.sub.length === 0 ||
      typeof parsed.employeeCode !== 'string' ||
      parsed.employeeCode.length === 0 ||
      typeof parsed.name !== 'string' ||
      parsed.name.length === 0 ||
      (parsed.role !== 'EMPLOYEE' && parsed.role !== 'ADMIN') ||
      typeof parsed.iat !== 'number' ||
      !Number.isFinite(parsed.iat) ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp)
    ) {
      return null;
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (parsed.exp <= nowSeconds) {
      return null;
    }

    return {
      sub: parsed.sub,
      employeeCode: parsed.employeeCode,
      role: parsed.role,
      name: parsed.name,
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
