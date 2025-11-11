"use client";

import { useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import { z } from 'zod';
import clsx from 'classnames';
import { v4 as uuidv4 } from 'uuid';

const fetcher = (url: string) => fetch(url).then(r => r.json());

const statusSchema = z.object({
  status: z.string(),
  done: z.boolean(),
  progressPercent: z.number().optional(),
  assetUri: z.string().optional(),
  error: z.string().optional(),
});

type Status = z.infer<typeof statusSchema>;

export default function Page() {
  const [prompt, setPrompt] = useState<string>(
    "An epic golden hour aerial dolly-in over a futuristic coastal city with waves crashing, anamorphic lens flares, rich cinematic color grading"
  );
  const [duration, setDuration] = useState<number>(8);
  const [fps, setFps] = useState<number>(24);
  const [seed, setSeed] = useState<number | undefined>(undefined);
  const [operation, setOperation] = useState<string | null>(null);
  const [assetUrl, setAssetUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => prompt.trim().length > 5 && !loading, [prompt, loading]);

  const { data: statusData } = useSWR<Status>(
    operation ? `/api/status?name=${encodeURIComponent(operation)}` : null,
    fetcher,
    { refreshInterval: operation ? 2500 : 0 }
  );

  const begin = useCallback(async () => {
    setLoading(true);
    setError(null);
    setAssetUrl(null);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          durationSeconds: duration,
          fps,
          seed: seed ?? undefined,
          requestId: uuidv4(),
          ultra8k: true,
          style: 'cinematic',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to start generation');
      setOperation(json.operationName);
    } catch (e: any) {
      setError(e.message || 'Failed to start');
      setLoading(false);
    }
  }, [prompt, duration, fps, seed]);

  const stopPollingWhenDone = useMemo(() => {
    if (!statusData) return false;
    return statusData.done === true;
  }, [statusData]);

  const tryResolveAsset = useCallback(async () => {
    if (!statusData?.done) return;
    if (statusData.error) {
      setError(statusData.error);
      setLoading(false);
      setOperation(null);
      return;
    }

    if (statusData.assetUri) {
      let url = statusData.assetUri;
      if (url.startsWith('gs://')) {
        const proxy = await fetch(`/api/proxy?uri=${encodeURIComponent(url)}`);
        const pj = await proxy.json();
        if (proxy.ok && pj.url) {
          url = pj.url;
        }
      }
      setAssetUrl(url);
    }
    setLoading(false);
    setOperation(null);
  }, [statusData]);

  // Resolve once done
  if (stopPollingWhenDone) {
    // fire and forget
    void tryResolveAsset();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <section className="card p-5 lg:col-span-1">
        <h2 className="text-lg font-semibold mb-4">Prompt</h2>
        <label className="label" htmlFor="prompt">Describe your cinematic scene</label>
        <textarea
          id="prompt"
          className="input h-40 resize-none"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Hyper-detailed cinematic description..."
        />

        <div className="grid grid-cols-3 gap-3 mt-4">
          <div>
            <label className="label" htmlFor="duration">Duration (s)</label>
            <input id="duration" className="input" type="number" min={2} max={20} value={duration}
              onChange={(e) => setDuration(Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="fps">FPS</label>
            <input id="fps" className="input" type="number" min={12} max={60} value={fps}
              onChange={(e) => setFps(Number(e.target.value))} />
          </div>
          <div>
            <label className="label" htmlFor="seed">Seed (opt)</label>
            <input id="seed" className="input" type="number" min={0} value={seed ?? ''}
              onChange={(e) => setSeed(e.target.value ? Number(e.target.value) : undefined)} />
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button className="btn-primary" disabled={!canSubmit} onClick={begin}>
            Generate 8K
          </button>
          <button className="btn-secondary" onClick={() => {
            setPrompt('A moody neo-noir night street, steady tracking shot with rain reflections, volumetric fog, anamorphic bokeh, dramatic backlighting, film grain, Dolby Vision color depth');
          }}>Use sample</button>
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-400">{error}</p>
        )}

        {operation && (
          <div className="mt-5">
            <h3 className="text-sm font-medium text-neutral-300 mb-2">Progress</h3>
            <Progress status={statusData} />
          </div>
        )}
      </section>

      <section className="card p-5 lg:col-span-2">
        <h2 className="text-lg font-semibold mb-4">Result</h2>
        {!assetUrl && (
          <div className="h-80 grid place-items-center text-neutral-500">
            {loading || operation ? (
              <span>Generating your cinematic 8K video?</span>
            ) : (
              <span>No video yet. Submit a prompt to begin.</span>
            )}
          </div>
        )}
        {assetUrl && (
          <VideoPlayer url={assetUrl} />
        )}
      </section>
    </div>
  );
}

function Progress({ status }: { status?: Status }) {
  const pct = Math.max(5, Math.min(99, status?.progressPercent ?? 5));
  const isDone = status?.done;
  const label = isDone ? 'Completed' : `Rendering ${pct.toFixed(0)}%`;
  return (
    <div>
      <div className="h-2 w-full rounded bg-white/10 overflow-hidden">
        <div className={clsx("h-full bg-brand-500 transition-all", isDone && 'bg-emerald-500')} style={{ width: `${isDone ? 100 : pct}%` }} />
      </div>
      <div className="mt-2 text-xs text-neutral-400">{label}</div>
    </div>
  );
}

function VideoPlayer({ url }: { url: string }) {
  return (
    <div>
      <video
        src={url}
        controls
        className="w-full aspect-video rounded-lg border border-white/10 bg-black"
      />
      <div className="mt-3 flex gap-3">
        <a className="btn-secondary" href={url} download>
          Download MP4
        </a>
        <a className="btn-secondary" href={url} target="_blank" rel="noreferrer">Open in new tab</a>
      </div>
    </div>
  );
}
