import type { IncomingMessage, ServerResponse } from 'node:http';
import { DeleteObjectsCommand, S3Client } from '@aws-sdk/client-s3';

async function readJsonBody(
  req: IncomingMessage & { body?: unknown }
): Promise<Record<string, unknown>> {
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

export async function handleDeleteObjectRequest(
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
  const accessKeyId = env.R2_ACCESS_KEY_ID;
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !bucket || !accessKeyId || !secretAccessKey) {
    return sendJson(res, 500, { error: 'R2 server environment variables are not configured' });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !supabaseUrl || !supabaseAnonKey) {
    return sendJson(res, 401, { error: 'Unauthorized' });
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
    const rawKeys = Array.isArray(body.keys) ? body.keys : [];
    const allowedPrefixes = [`elements/${userId}/`, `avatars/${userId}/`];

    const safeKeys = rawKeys
      .filter((k): k is string => typeof k === 'string' && k.length > 0 && !k.includes('..'))
      .filter((k) => allowedPrefixes.some((prefix) => k.startsWith(prefix)))
      .slice(0, 20);

    if (safeKeys.length === 0) {
      return sendJson(res, 200, { deleted: [] });
    }

    const s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });

    await s3.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: safeKeys.map((Key) => ({ Key })),
          Quiet: true,
        },
      })
    );

    return sendJson(res, 200, { deleted: safeKeys });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete R2 objects';
    return sendJson(res, 500, { error: message });
  }
}

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
) {
  return handleDeleteObjectRequest(req, res, process.env);
}
