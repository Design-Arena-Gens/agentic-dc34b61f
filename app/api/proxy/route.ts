import { NextResponse } from 'next/server';
import { signGcsUrl } from '@/lib/gcp';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const uri = searchParams.get('uri');
  if (!uri) return NextResponse.json({ error: 'Missing uri' }, { status: 400 });

  try {
    if (!uri.startsWith('gs://')) return NextResponse.json({ url: uri });
    const url = await signGcsUrl(uri);
    return NextResponse.json({ url });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to sign URL' }, { status: 400 });
  }
}
