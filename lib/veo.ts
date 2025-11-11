import { getAccessToken } from './gcp';
import { getEnv } from './env';

export type StartOptions = {
  prompt: string;
  durationSeconds: number;
  fps: number;
  requestId?: string;
  seed?: number;
  ultra8k?: boolean;
  style?: 'cinematic' | string;
};

export async function startVeoGeneration(opts: StartOptions): Promise<{ operationName: string }>
{
  const { GOOGLE_PROJECT_ID, GOOGLE_LOCATION, GOOGLE_VEO_BUCKET } = getEnv();

  const accessToken = await getAccessToken();

  const model = 'veo-3.1';
  const endpoint = `https://${GOOGLE_LOCATION}-aiplatform.googleapis.com/v1/projects/${GOOGLE_PROJECT_ID}/locations/${GOOGLE_LOCATION}/publishers/google/models/${model}:generateVideo`;

  const resolution = opts.ultra8k ? { width: 7680, height: 4320 } : { width: 1920, height: 1080 };

  const body: any = {
    prompt: {
      text: opts.prompt,
    },
    videoConfig: {
      resolution,
      frameRate: Math.min(60, Math.max(12, opts.fps)),
      durationSeconds: Math.min(20, Math.max(2, opts.durationSeconds)),
      aspectRatio: '16:9',
    },
    generationConfig: {
      seed: typeof opts.seed === 'number' ? opts.seed : undefined,
      style: opts.style ?? 'cinematic',
      quality: 'ultra',
    },
    output: GOOGLE_VEO_BUCKET ? {
      gcsUri: `gs://${GOOGLE_VEO_BUCKET}/veo/${Date.now()}-${Math.random().toString(36).slice(2)}.mp4`,
      mimeType: 'video/mp4'
    } : undefined,
    requestId: opts.requestId,
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const json: any = await res.json();
  if (!res.ok) {
    const message = json?.error?.message || json?.message || 'Failed to start Veo generation';
    throw new Error(message);
  }

  const name: string | undefined = json?.name || json?.operation || json?.operationName;
  if (!name) throw new Error('No operation name returned from Vertex AI');

  return { operationName: name };
}

export async function getOperationStatus(operationName: string): Promise<{ done: boolean; progressPercent?: number; assetUri?: string; error?: string; raw?: any }>
{
  const { GOOGLE_LOCATION } = getEnv();
  const accessToken = await getAccessToken();

  const cleanName = operationName.startsWith('projects/') ? operationName : `projects/-/locations/${GOOGLE_LOCATION}/operations/${operationName}`;
  const url = `https://${GOOGLE_LOCATION}-aiplatform.googleapis.com/v1/${encodeURI(cleanName)}`;

  const res = await fetch(url, {
    headers: { 'Authorization': `Bearer ${accessToken}` },
  });
  const json: any = await res.json();
  if (!res.ok) {
    return { done: true, error: json?.error?.message || json?.message || 'Failed to fetch operation', raw: json };
  }

  const done: boolean = Boolean(json.done);
  const progress = json?.metadata?.progressPercent ?? json?.metadata?.progressPercentOverall;

  let assetUri: string | undefined;
  // Try common places for the result asset uri
  const response = json.response || json.result || json.results;
  if (response?.outputUri) assetUri = response.outputUri;
  if (!assetUri && response?.videoUri) assetUri = response.videoUri;
  if (!assetUri && response?.artifacts?.[0]?.uri) assetUri = response.artifacts[0].uri;
  if (!assetUri && response?.assets?.[0]?.uri) assetUri = response.assets[0].uri;

  return { done, progressPercent: typeof progress === 'number' ? progress : undefined, assetUri, raw: json };
}
