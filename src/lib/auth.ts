/**
 * 认证工具 - Edge 兼容 (可在 middleware 中使用)
 *
 * 使用 HMAC-SHA256 签名的 cookie 存储 session
 * session payload 包含: uid, mcp(must_change_password), exp
 */

const SECRET = process.env.AUTH_SECRET || 'company-internal-secret-key-2026';
const COOKIE_NAME = 'cmp_session';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7天 (毫秒)

interface SessionPayload {
  uid: number;
  mcp: boolean; // must_change_password
  exp: number;
}

// ============ Base64URL 编解码 (Edge 兼容) ============
function base64urlEncode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach(b => { binary += String.fromCharCode(b); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlDecode(str: string): string {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// ============ HMAC 签名 (Web Crypto API, Edge 兼容) ============
async function hmacSign(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// ============ Session Token ============

/** 创建 session token (登录成功后调用) */
export async function createSessionToken(userId: number, mustChangePassword: boolean): Promise<string> {
  const payload: SessionPayload = {
    uid: userId,
    mcp: mustChangePassword,
    exp: Date.now() + SESSION_MAX_AGE_MS,
  };
  const encoded = base64urlEncode(JSON.stringify(payload));
  const signature = await hmacSign(encoded);
  return `${encoded}.${signature}`;
}

/** 验证并解析 session token (middleware 中调用) */
export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;

  const expected = await hmacSign(encoded);
  if (expected !== signature) return null;

  try {
    const payload = JSON.parse(base64urlDecode(encoded)) as SessionPayload;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
export const SESSION_COOKIE_MAX_AGE = SESSION_MAX_AGE_MS / 1000; // 秒, 用于 Set-Cookie
