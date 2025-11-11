import { NextResponse } from 'next/server';
import { z } from 'zod';
import { startVeoGeneration } from '@/lib/veo';

const bodySchema = z.object({
  prompt: z.string().min(6),
  durationSeconds: z.number().int().min(2).max(20),
  fps: z.number().int().min(12).max(60),
  seed: z.number().int().optional(),
  requestId: z.string().optional(),
  ultra8k: z.boolean().optional(),
  style: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = bodySchema.parse(json);

    const { operationName } = await startVeoGeneration(parsed);
    return NextResponse.json({ operationName });
  } catch (e: any) {
    const message = e?.message || 'Failed to initiate generation';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
