'use client';

import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  X,
  ArrowLeft,
  ArrowRight,
  Star,
  FileText,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { useToast } from './ToastProvider';

interface FileUploadZoneProps {
  label: string;
  hint?: string;
  folder: 'properties' | 'floor-plans' | 'brochures' | 'agents';
  accept?: string;
  multiple?: boolean;
  urls: string[];
  onChange: (urls: string[]) => void;
  primaryUrl?: string;
  onSetPrimary?: (url: string) => void;
  mode?: 'image' | 'pdf' | 'mixed';
}

export default function FileUploadZone({
  label,
  hint,
  folder,
  accept = 'image/jpeg,image/png,image/webp',
  multiple = true,
  urls,
  onChange,
  primaryUrl,
  onSetPrimary,
  mode = 'image',
}: FileUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const toUpload = multiple ? files : [files[0]];
    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < toUpload.length; i++) {
        const file = toUpload[i];
        setProgressText(`Uploading ${i + 1} of ${toUpload.length}...`);

        const signRes = await fetch('/api/crm/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            contentType: file.type,
            fileSize: file.size,
            folder,
          }),
        });

        const signData = await signRes.json();
        if (!signRes.ok || !signData.signedUrl) {
          toast.error(signData.error || `Failed to prepare upload for ${file.name}.`);
          continue;
        }

        const putRes = await fetch(signData.signedUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
          },
          body: file,
        });

        if (!putRes.ok) {
          toast.error(`Direct storage upload failed for ${file.name}.`);
          continue;
        }

        uploadedUrls.push(signData.publicUrl);
      }

      if (uploadedUrls.length > 0) {
        if (multiple) {
          const next = [...urls, ...uploadedUrls];
          onChange(next);
          if (onSetPrimary && !primaryUrl) {
            onSetPrimary(next[0]);
          }
        } else {
          onChange([uploadedUrls[0]]);
          if (onSetPrimary) {
            onSetPrimary(uploadedUrls[0]);
          }
        }
        toast.success(
          uploadedUrls.length === 1
            ? 'File uploaded to Supabase Storage.'
            : `${uploadedUrls.length} files uploaded.`,
        );
      }
    } catch {
      toast.error('Upload error. Check your network and try again.');
    } finally {
      setUploading(false);
      setProgressText('');
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function moveItem(index: number, delta: number) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= urls.length) return;
    const next = [...urls];
    const [moved] = next.splice(index, 1);
    next.splice(nextIdx, 0, moved);
    onChange(next);
  }

  function removeItem(url: string) {
    const next = urls.filter((u) => u !== url);
    onChange(next);
    if (onSetPrimary && primaryUrl === url) {
      onSetPrimary(next[0] || '');
    }
  }

  function isPdf(url: string) {
    return url.toLowerCase().split('?')[0].endsWith('.pdf') || mode === 'pdf';
  }

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#141311]/70">
            {label}
          </p>
          {hint && <p className="mt-0.5 text-xs text-[#141311]/45">{hint}</p>}
        </div>
        {uploading && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D96B27]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {progressText || 'Uploading...'}
          </span>
        )}
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!uploading && e.dataTransfer.files) {
            uploadFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => !uploading && inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition ${
          dragging
            ? 'border-[#D96B27] bg-[#D96B27]/8'
            : 'border-[#141311]/15 bg-white hover:border-[#D96B27]/50 hover:bg-[#FBF9F6]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => e.target.files && uploadFiles(e.target.files)}
          className="hidden"
        />
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#141311]/5 text-[#D96B27]">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <UploadCloud className="h-5 w-5" />
          )}
        </div>
        <p className="mt-2.5 text-sm font-medium text-[#141311]">
          {uploading ? 'Uploading directly to storage...' : 'Drag & drop files here, or click to browse'}
        </p>
        <p className="mt-1 text-[11px] text-[#141311]/45">
          {mode === 'pdf'
            ? 'PDF up to 20 MB'
            : mode === 'mixed'
              ? 'JPG, PNG, WebP, or PDF up to 20 MB'
              : 'JPG, PNG, or WebP up to 20 MB each'}
        </p>
      </div>

      {/* Preview grid */}
      {urls.length > 0 && (
        <div className={multiple ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3' : 'grid gap-3'}>
          {urls.map((url, idx) => {
            const pdf = isPdf(url);
            const isPrimary = primaryUrl ? primaryUrl === url : idx === 0;

            if (pdf) {
              return (
                <div
                  key={`${url}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#141311]/10 bg-white px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D96B27]/12 text-[#D96B27]">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#141311]">
                        {decodeURIComponent(url.split('/').pop()?.split('?')[0] || 'Document.pdf')}
                      </p>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#D96B27] hover:underline"
                      >
                        Preview <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(url)}
                    aria-label="Remove file"
                    className="rounded-full p-1.5 text-[#141311]/45 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={`${url}-${idx}`}
                className="group relative overflow-hidden rounded-2xl border border-[#141311]/10 bg-white"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#141311]/5">
                  <img
                    src={url}
                    alt={`Uploaded asset ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>

                {onSetPrimary && isPrimary && (
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#141311]/85 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                    <Star className="h-3 w-3 fill-[#E88446] text-[#E88446]" />
                    Cover
                  </span>
                )}

                <div className="flex items-center justify-between gap-1 border-t border-[#141311]/8 px-2.5 py-2">
                  <div className="flex items-center gap-1">
                    {multiple && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, -1)}
                          aria-label="Move left"
                          className="rounded-lg p-1 text-[#141311]/50 transition hover:bg-[#141311]/6 hover:text-[#141311] disabled:opacity-30"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === urls.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          aria-label="Move right"
                          className="rounded-lg p-1 text-[#141311]/50 transition hover:bg-[#141311]/6 hover:text-[#141311] disabled:opacity-30"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    {onSetPrimary && !isPrimary && (
                      <button
                        type="button"
                        onClick={() => onSetPrimary(url)}
                        className="rounded-lg px-2 py-1 text-[10px] font-semibold text-[#141311]/65 transition hover:bg-[#D96B27]/12 hover:text-[#D96B27]"
                      >
                        Set cover
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(url)}
                    aria-label="Remove image"
                    className="rounded-lg p-1 text-[#141311]/45 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
