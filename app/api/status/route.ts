import { NextResponse } from 'next/server';
import { getOperationStatus } from '@/lib/veo';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get('name');
  if (!name) return NextResponse.json({ error: 'Missing operation name' }, { status: 400 });

  try {
    const { done, progressPercent, assetUri, error } = await getOperationStatus(name);
    return NextResponse.json({ status: done ? (error ? 'error' : 'done') : 'running', done, progressPercent, assetUri, error });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to fetch status' }, { status: 400 });
  }
}
