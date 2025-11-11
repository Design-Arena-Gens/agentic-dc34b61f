import { GoogleAuth } from 'google-auth-library';
import { Storage } from '@google-cloud/storage';
import { getEnv } from './env';

export async function getAccessToken(): Promise<string> {
  const auth = new GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
    credentials: getServiceAccountFromEnv(),
  });
  const client = await auth.getClient();
  const token = await client.getAccessToken();
  if (!token || !token.token) throw new Error('Failed to obtain Google access token');
  return token.token;
}

function getServiceAccountFromEnv(): any | undefined {
  const key = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!key) return undefined;
  try {
    // Accept raw JSON or base64-encoded JSON
    const jsonStr = isProbablyBase64(key) ? Buffer.from(key, 'base64').toString('utf8') : key;
    return JSON.parse(jsonStr);
  } catch {
    return undefined;
  }
}

function isProbablyBase64(str: string): boolean {
  return /^[A-Za-z0-9+/=]+$/.test(str) && str.length % 4 === 0;
}

export async function signGcsUrl(gsUri: string, expiresInSeconds = 3600): Promise<string> {
  const { GOOGLE_VEO_BUCKET } = getEnv();
  const credentials = getServiceAccountFromEnv();
  const storage = new Storage({ credentials });

  const { bucket, object } = parseGsUri(gsUri);
  const targetBucket = storage.bucket(bucket || GOOGLE_VEO_BUCKET || '');
  const file = targetBucket.file(object);

  const [url] = await file.getSignedUrl({
    action: 'read',
    version: 'v4',
    expires: Date.now() + expiresInSeconds * 1000,
    responseDisposition: 'inline',
  });
  return url;
}

export function parseGsUri(gsUri: string): { bucket: string; object: string } {
  if (!gsUri.startsWith('gs://')) throw new Error('Invalid gs:// URI');
  const without = gsUri.slice('gs://'.length);
  const firstSlash = without.indexOf('/');
  if (firstSlash === -1) throw new Error('Invalid gs:// path');
  return { bucket: without.slice(0, firstSlash), object: without.slice(firstSlash + 1) };
}
