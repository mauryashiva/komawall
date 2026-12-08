'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Film,
  ImagePlus,
  Loader2,
  Sparkles,
  Terminal,
  Upload,
  X,
} from 'lucide-react';
import { CopyButton } from '@components/ui/CopyButton';
import { FRONTEND_CONFIG } from '@lib/config';
import {
  CATEGORY_LABELS,
  type AnimationCategory,
  type AnimationItem,
} from '@/types/animation';

const CATEGORY_OPTIONS: AnimationCategory[] = [
  'anime-movies',
  'shonen-action',
  'cyberpunk-anime',
  'fantasy-spirit',
  'sci-fi-cosmos',
];

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface UploadProgressState {
  percent: number;
  loadedBytes: number;
  totalBytes: number;
  phase: 'transferring' | 'processing';
}

interface DirectUploadSession {
  provider: string;
  uploadUrl: string;
  fields: Record<string, string>;
  key: string;
}

interface UploadSignatureResponse {
  directUploadSupported: boolean;
  provider: string;
  slug: string;
  video: DirectUploadSession | null;
  thumbnail: DirectUploadSession | null;
}

interface CloudinaryUploadJson {
  public_id: string;
  secure_url: string;
  width?: number;
  height?: number;
}

export function UploadSceneClient() {
  const router = useRouter();
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  const [providerName, setProviderName] = useState<string>('local');
  const [maxSizeMb, setMaxSizeMb] = useState<number>(100);

  const [title, setTitle] = useState('');
  const [seriesMood, setSeriesMood] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AnimationCategory>('shonen-action');
  const [tags, setTags] = useState('anime, character, live');

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState<UploadProgressState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedItem, setUploadedItem] = useState<AnimationItem | null>(null);

  const previewUrl = useMemo(
    () => (videoFile ? URL.createObjectURL(videoFile) : null),
    [videoFile],
  );

  useEffect(() => {
    fetch(`${FRONTEND_CONFIG.apiUrl}/api/v1/media/provider`)
      .then((res) => res.json())
      .then(
        (json: {
          success?: boolean;
          data?: { provider: string; maxVideoSizeMb: number };
        }) => {
          if (json.success && json.data) {
            setProviderName(json.data.provider);
            setMaxSizeMb(json.data.maxVideoSizeMb);
          }
        },
      )
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const postFormWithProgress = <T,>(
    url: string,
    formData: FormData,
    fallbackBytes: number,
    onDoneParse: (status: number, text: string) => T,
  ): Promise<T> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhrRef.current = xhr;

      xhr.open('POST', url);
      xhr.timeout = 300_000;

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable || event.total <= 0) {
          return;
        }
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        setProgress({
          percent: pct,
          loadedBytes: event.loaded,
          totalBytes: event.total,
          phase: pct >= 100 ? 'processing' : 'transferring',
        });
      };

      xhr.upload.onload = () => {
        setProgress((prev) => ({
          percent: 100,
          loadedBytes: prev?.totalBytes ?? fallbackBytes,
          totalBytes: prev?.totalBytes ?? fallbackBytes,
          phase: 'processing',
        }));
      };

      xhr.onload = () => {
        xhrRef.current = null;
        try {
          resolve(onDoneParse(xhr.status, xhr.responseText));
        } catch (err) {
          reject(err instanceof Error ? err : new Error(String(err)));
        }
      };

      xhr.onerror = () => {
        xhrRef.current = null;
        reject(new Error('Network error while uploading media.'));
      };

      xhr.ontimeout = () => {
        xhrRef.current = null;
        reject(
          new Error(
            'Upload timed out. Try a shorter or smaller compressed .mp4/.webm loop.',
          ),
        );
      };

      xhr.onabort = () => {
        xhrRef.current = null;
        reject(new Error('Upload canceled.'));
      };

      xhr.send(formData);
    });
  };

  const parseBackendEnvelope = <T,>(status: number, text: string): T => {
    const json = JSON.parse(text) as {
      success: boolean;
      data?: T;
      message?: string | string[];
    };
    if (status >= 200 && status < 300 && json.success && json.data !== undefined) {
      return json.data;
    }
    const msg = Array.isArray(json.message)
      ? json.message.join(', ')
      : json.message ?? `Request failed (HTTP ${status}).`;
    throw new Error(msg);
  };

  const parseCloudinaryUpload = (
    status: number,
    text: string,
  ): CloudinaryUploadJson => {
    const json = JSON.parse(text) as CloudinaryUploadJson & {
      error?: { message?: string };
    };
    if (status >= 200 && status < 300 && json.secure_url) {
      return json;
    }
    throw new Error(
      json.error?.message ?? `Cloudinary upload failed (HTTP ${status}).`,
    );
  };

  const uploadDirectToCloudinary = async (
    session: UploadSignatureResponse,
    selectedVideo: File,
  ): Promise<AnimationItem> => {
    if (!session.video) {
      throw new Error('Missing video signature payload.');
    }

    const videoForm = new FormData();
    for (const [key, value] of Object.entries(session.video.fields)) {
      videoForm.append(key, value);
    }
    videoForm.append('file', selectedVideo);

    const uploadedVideo = await postFormWithProgress(
      session.video.uploadUrl,
      videoForm,
      selectedVideo.size,
      parseCloudinaryUpload,
    );

    let uploadedThumb: CloudinaryUploadJson | null = null;
    if (thumbnailFile && session.thumbnail) {
      const thumbForm = new FormData();
      for (const [key, value] of Object.entries(session.thumbnail.fields)) {
        thumbForm.append(key, value);
      }
      thumbForm.append('file', thumbnailFile);

      uploadedThumb = await postFormWithProgress(
        session.thumbnail.uploadUrl,
        thumbForm,
        thumbnailFile.size,
        parseCloudinaryUpload,
      );
    }

    const width =
      uploadedVideo.width ||
      previewVideoRef.current?.videoWidth ||
      1920;
    const height =
      uploadedVideo.height ||
      previewVideoRef.current?.videoHeight ||
      1080;

    const parsedTags = tags
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 8);

    const registerRes = await fetch(
      `${FRONTEND_CONFIG.apiUrl}/api/v1/animations/register`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: session.slug,
          title: title.trim(),
          seriesMood: seriesMood.trim() || undefined,
          description: description.trim() || undefined,
          category,
          tags: parsedTags.length > 0 ? parsedTags : ['anime', 'character', 'live'],
          width,
          height,
          fps: 60,
          videoUrl: uploadedVideo.secure_url,
          videoKey: uploadedVideo.public_id,
          thumbnailUrl: uploadedThumb?.secure_url,
          thumbnailKey: uploadedThumb?.public_id,
        }),
      },
    );

    return parseBackendEnvelope<AnimationItem>(
      registerRes.status,
      await registerRes.text(),
    );
  };

  const uploadViaBackendMultipart = async (
    selectedVideo: File,
  ): Promise<AnimationItem> => {
    const formData = new FormData();
    formData.append('video', selectedVideo);
    if (thumbnailFile) {
      formData.append('thumbnail', thumbnailFile);
    }
    formData.append('title', title.trim());
    if (seriesMood.trim()) formData.append('seriesMood', seriesMood.trim());
    if (description.trim()) formData.append('description', description.trim());
    formData.append('category', category);
    formData.append('tags', tags);

    if (previewVideoRef.current?.videoWidth) {
      formData.append('width', String(previewVideoRef.current.videoWidth));
    }
    if (previewVideoRef.current?.videoHeight) {
      formData.append('height', String(previewVideoRef.current.videoHeight));
    }

    return postFormWithProgress(
      `${FRONTEND_CONFIG.apiUrl}/api/v1/animations/upload`,
      formData,
      selectedVideo.size,
      parseBackendEnvelope<AnimationItem>,
    );
  };

  const handleCancelUpload = () => {
    xhrRef.current?.abort();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!videoFile) {
      setError('Please select an .mp4 or .webm anime character video.');
      return;
    }
    if (videoFile.size > maxSizeMb * 1024 * 1024) {
      setError(
        `Selected video is ${formatMb(videoFile.size)}, which exceeds the ${maxSizeMb} MB limit. Compress or trim the clip under ${maxSizeMb} MB.`,
      );
      return;
    }
    if (!title.trim()) {
      setError('Please enter a scene title.');
      return;
    }

    setSubmitting(true);
    setProgress({
      percent: 0,
      loadedBytes: 0,
      totalBytes: videoFile.size,
      phase: 'transferring',
    });

    try {
      const sigRes = await fetch(
        `${FRONTEND_CONFIG.apiUrl}/api/v1/animations/upload-signature`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            seriesMood: seriesMood.trim() || undefined,
            description: description.trim() || undefined,
            category,
            tags,
            hasThumbnail: Boolean(thumbnailFile),
          }),
        },
      );

      const sigPayload = parseBackendEnvelope<UploadSignatureResponse>(
        sigRes.status,
        await sigRes.text(),
      );

      const created = sigPayload.directUploadSupported
        ? await uploadDirectToCloudinary(sigPayload, videoFile)
        : await uploadViaBackendMultipart(videoFile);

      setUploadedItem(created);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSubmitting(false);
      setProgress(null);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050508] text-zinc-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[440px] bg-studio-dots opacity-40 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-0 h-72 w-[580px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#efff4f]/[0.06] blur-[120px]"
      />

      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#050508]/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Gallery</span>
          </Link>

          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] font-medium text-zinc-300">
            <Cloud className="h-3.5 w-3.5 text-cyan-400" />
            <span>Storage: {providerName.toUpperCase()}</span>
          </span>
        </div>
      </header>

      <main className="relative mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="mb-7 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-zinc-300">
            <Sparkles className="h-3 w-3 text-[#efff4f]" />
            <span>Creator Studio · Any Video Loop</span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Publish a live desktop wallpaper.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Upload any{' '}
            <code className="rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-zinc-200">
              .mp4
            </code>{' '}
            or{' '}
            <code className="rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-zinc-200">
              .webm
            </code>{' '}
            video — anime, cinema, gaming, or 3D renders — up to {maxSizeMb} MB.{' '}
            {providerName === 'cloudinary'
              ? 'Uploaded directly from your browser to Cloudinary CDN.'
              : `Stored cleanly via ${providerName}.`}
          </p>
        </div>

        {uploadedItem ? (
          <div className="studio-panel animate-fade-up rounded-3xl border border-[#efff4f]/30 p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#efff4f]/35 bg-[#efff4f]/15 text-[#efff4f]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#efff4f]">
                  Published · {uploadedItem.storageProvider}
                </span>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
                  {uploadedItem.title} is live
                </h2>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Run this command in Windows CMD on any laptop or PC (no Node.js needed):
                </p>

                <div className="mt-4 rounded-2xl border border-[#efff4f]/25 bg-black/75 p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                      <Terminal className="h-3.5 w-3.5 text-[#efff4f]" />
                      Windows CMD Command
                    </span>
                    <CopyButton
                      text={uploadedItem.winCommand ?? uploadedItem.cmdCommand ?? ''}
                      label="Copy CMD"
                    />
                  </div>
                  <pre className="overflow-x-auto rounded-xl border border-white/[0.06] bg-black px-3.5 py-2.5 font-mono text-xs text-[#efff4f]">
                    {uploadedItem.winCommand ?? uploadedItem.cmdCommand}
                  </pre>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    href={`/w/${uploadedItem.slug}`}
                    className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-[#efff4f]"
                  >
                    Open Scene Stage
                  </Link>
                  <Link
                    href="/"
                    className="rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white transition hover:border-white/25 hover:bg-white/[0.12]"
                  >
                    View in Gallery
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedItem(null);
                      setTitle('');
                      setSeriesMood('');
                      setDescription('');
                      setVideoFile(null);
                      setThumbnailFile(null);
                    }}
                    className="rounded-xl border border-white/12 bg-white/[0.06] px-4 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/25 hover:bg-white/[0.12] hover:text-white"
                  >
                    Upload Another
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="studio-panel grid gap-6 rounded-3xl border border-white/[0.09] p-5 sm:p-7 lg:grid-cols-12"
          >
            <div className="space-y-4 lg:col-span-5">
              <label className="group block cursor-pointer rounded-2xl border border-dashed border-white/20 bg-black/40 p-4 text-center transition hover:border-[#efff4f]/45 hover:bg-white/[0.03]">
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
                {previewUrl ? (
                  <div className="space-y-2.5">
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
                      <video
                        ref={previewVideoRef}
                        src={previewUrl}
                        muted
                        loop
                        autoPlay
                        playsInline
                        className="aspect-video w-full object-cover"
                      />
                    </div>
                    {videoFile && (
                      <p className="truncate font-mono text-[11px] text-zinc-400">
                        {videoFile.name} · {formatMb(videoFile.size)}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center py-10">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.04] transition group-hover:border-[#efff4f]/40 group-hover:bg-[#efff4f]/10">
                      <Film className="h-6 w-6 text-[#efff4f]" />
                    </div>
                    <span className="mt-3 text-xs font-semibold text-white">
                      Select Video File (.mp4 / .webm)
                    </span>
                    <span className="mt-1 text-[11px] text-zinc-500">
                      Max {maxSizeMb} MB · Auto-loops on hover &amp; desktop
                    </span>
                  </div>
                )}
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-white/[0.09] bg-black/40 px-4 py-3 text-xs transition hover:border-white/25 hover:bg-white/[0.03]">
                <span className="flex min-w-0 items-center gap-2.5 text-zinc-300">
                  <ImagePlus className="h-4 w-4 shrink-0 text-cyan-400" />
                  <span className="truncate">
                    {thumbnailFile
                      ? `${thumbnailFile.name} (${formatMb(thumbnailFile.size)})`
                      : 'Optional Poster Image (.png / .jpg)'}
                  </span>
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    setThumbnailFile(e.target.files?.[0] ?? null)
                  }
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Scene Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Midnight Rain Rooftop Loop"
                  className="w-full rounded-xl border border-white/[0.09] bg-black/60 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/30 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Source / Series / Mood
                  </label>
                  <input
                    type="text"
                    value={seriesMood}
                    onChange={(e) => setSeriesMood(e.target.value)}
                    placeholder="e.g. Anime, Cyberpunk, Ambient"
                    className="w-full rounded-xl border border-white/[0.09] bg-black/60 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/30 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as AnimationCategory)
                    }
                    className="w-full rounded-xl border border-white/[0.09] bg-[#090a0f] px-3.5 py-2.5 text-sm text-white transition focus:border-white/30 focus:outline-none"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.09] bg-black/60 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/30 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the motion loop, lighting, or scene atmosphere..."
                  className="w-full rounded-xl border border-white/[0.09] bg-black/60 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 transition focus:border-white/30 focus:outline-none"
                />
              </div>

              {progress && (
                <div className="space-y-2 rounded-2xl border border-[#efff4f]/25 bg-black/75 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-white">
                      {progress.phase === 'transferring'
                        ? `Uploading video... ${progress.percent}%`
                        : `Finalizing scene registration...`}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-zinc-400">
                        {formatMb(progress.loadedBytes)} /{' '}
                        {formatMb(progress.totalBytes)}
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelUpload}
                        aria-label="Cancel upload"
                        className="rounded-lg border border-white/15 bg-white/[0.05] p-1 text-zinc-300 transition hover:bg-white/15 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      style={{ width: `${progress.percent}%` }}
                      className={`h-full rounded-full transition-all duration-150 ${
                        progress.phase === 'processing'
                          ? 'animate-pulse bg-cyan-400'
                          : 'bg-[#efff4f]'
                      }`}
                    />
                  </div>
                </div>
              )}

              {error && (
                <p className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-white/5 transition hover:bg-[#efff4f] active:scale-[0.99] disabled:opacity-60"
              >
                {submitting && progress ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      {progress.phase === 'transferring'
                        ? `Uploading ${progress.percent}%`
                        : 'Finalizing...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    <span>Publish Live Wallpaper</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
