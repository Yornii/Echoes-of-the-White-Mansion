import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const ALLOWED_CONTENT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'video/mp4',
]);

function getExtension(contentType: string, filename?: string): string {
  const fromName = filename?.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (fromName && fromName.length <= 5) return fromName;
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/avif': 'avif',
    'video/mp4': 'mp4',
  };
  return map[contentType] || 'bin';
}

async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export async function handleUploadUrlRequest(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
  env: Record<string, string | undefined> = process.env
) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const supabaseUrl = env.VITE_SUPABASE_URL;
  const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;
  const accountId = env.R2_ACCOUNT_ID;
  const bucket = env.R2_BUCKET_NAME;
  const publicUrl = env.R2_PUBLIC_URL?.replace(/\/+$/, '');
  const accessKeyId = env.R2_ACCESS_KEY_ID;
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !bucket || !publicUrl || !accessKeyId || !secretAccessKey) {
    return sendJson(res, 500, { error: 'R2 server environment variables are not configured' });
  }

  // Verify Supabase Auth JWT from Authorization header
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !supabaseUrl || !supabaseAnonKey) {
    return sendJson(res, 401, { error: 'Unauthorized: please sign in to upload' });
  }

  let userId = '';
  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseAnonKey,
      },
    });
    if (!userRes.ok) {
      return sendJson(res, 401, { error: 'Invalid or expired session' });
    }
    const userData = (await userRes.json()) as { id?: string };
    if (!userData.id) {
      return sendJson(res, 401, { error: 'User not found' });
    }
    userId = userData.id;
  } catch {
    return sendJson(res, 502, { error: 'Failed to verify authentication with Supabase' });
  }

  try {
    const body = await readJsonBody(req);
    const contentType = String(body.contentType || '');
    const filename = typeof body.filename === 'string' ? body.filename : undefined;
    const sizeBytes = Number(body.sizeBytes || 0);
    const folder = body.folder === 'avatars' ? 'avatars' : 'elements';

    if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
      return sendJson(res, 400, { error: `Unsupported content type: ${contentType}` });
    }
    const maxBytes = folder === 'avatars' ? 5 * 1024 * 1024 : 20 * 1024 * 1024;
    if (sizeBytes > maxBytes) {
      return sendJson(res, 400, {
        error: folder === 'avatars' ? 'Avatar exceeds 5MB limit' : 'File exceeds 20MB limit',
      });
    }

    const ext = getExtension(contentType, filename);
    const key = `${folder}/${userId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

    const s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

    return sendJson(res, 200, {
      uploadUrl,
      publicUrl: `${publicUrl}/${key}`,
      key,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create upload URL';
    return sendJson(res, 500, { error: message });
  }
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
) {
  return handleUploadUrlRequest(req, res, process.env);
}
