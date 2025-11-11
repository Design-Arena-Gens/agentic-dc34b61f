import { z } from 'zod';

const envSchema = z.object({
  GOOGLE_PROJECT_ID: z.string().min(1),
  GOOGLE_LOCATION: z.string().min(1).default('us-central1'),
  GOOGLE_VEO_BUCKET: z.string().optional(),
  GOOGLE_SERVICE_ACCOUNT_KEY: z.string().optional(), // JSON string
});

type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse({
    GOOGLE_PROJECT_ID: process.env.GOOGLE_PROJECT_ID,
    GOOGLE_LOCATION: process.env.GOOGLE_LOCATION ?? 'us-central1',
    GOOGLE_VEO_BUCKET: process.env.GOOGLE_VEO_BUCKET,
    GOOGLE_SERVICE_ACCOUNT_KEY: process.env.GOOGLE_SERVICE_ACCOUNT_KEY,
  });
  if (!parsed.success) {
    const issue = parsed.error.issues?.[0];
    const msg = issue?.message || 'Invalid environment configuration';
    throw new Error(msg);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}
