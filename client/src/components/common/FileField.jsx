import { useEffect, useId, useState } from 'react';
import { UploadCloud, X } from 'lucide-react';
import { IMAGE_TYPES, MAX_IMAGE_MB, MAX_VIDEO_MB, VIDEO_TYPES } from '../../constants';

const MB = 1024 * 1024;

/** Check a chosen file against the same rules the server enforces. Returns an error message or ''. */
export function validateFile(file, allowVideo) {
  const isImage = IMAGE_TYPES.includes(file.type);
  const isVideo = allowVideo && VIDEO_TYPES.includes(file.type);
  if (!isImage && !isVideo) {
    return allowVideo
      ? 'Choose a JPG, PNG, GIF or WebP image, or an MP4, WebM or MOV video.'
      : 'Choose a JPG, PNG, GIF or WebP image.';
  }
  const limit = isImage ? MAX_IMAGE_MB : MAX_VIDEO_MB;
  if (file.size > limit * MB) return `${isImage ? 'Images' : 'Videos'} must be ${limit} MB or smaller.`;
  return '';
}

/**
 * File picker that works with keyboard and screen readers (the real input
 * stays focusable), validates type and size before upload, and previews images.
 */
export default function FileField({ label, file, onChange, allowVideo = false, hint }) {
  const id = useId();
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const choose = (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = ''; // allow picking the same file again
    if (!chosen) return;
    const problem = validateFile(chosen, allowVideo);
    setError(problem);
    onChange(problem ? null : chosen);
  };

  const accept = [...IMAGE_TYPES, ...(allowVideo ? VIDEO_TYPES : [])].join(',');
  const defaultHint = allowVideo
    ? `JPG, PNG, GIF or WebP up to ${MAX_IMAGE_MB} MB, or MP4, WebM or MOV up to ${MAX_VIDEO_MB} MB.`
    : `JPG, PNG, GIF or WebP, up to ${MAX_IMAGE_MB} MB.`;

  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative rounded-xl border border-dashed border-slate-400 bg-slate-50 p-4 transition focus-within:border-ink focus-within:ring-4 focus-within:ring-amber-200 hover:border-amber-500 hover:bg-amber-50">
        <input
          id={id}
          type="file"
          accept={accept}
          onChange={choose}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          aria-describedby={`${id}-hint`}
          aria-invalid={error ? 'true' : undefined}
        />
        <div className="pointer-events-none flex items-center gap-4">
          {preview ? (
            <img src={preview} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
          ) : (
            <UploadCloud className="shrink-0 text-slate-600" size={28} aria-hidden="true" />
          )}
          <div className="min-w-0 text-sm">
            {file ? (
              <>
                <p className="truncate font-bold text-ink">{file.name}</p>
                <p className="text-slate-600">{(file.size / MB).toFixed(1)} MB selected</p>
              </>
            ) : (
              <p className="font-bold text-ink">Choose a file</p>
            )}
          </div>
        </div>
      </div>
      {file && (
        <button type="button" onClick={() => onChange(null)} className="link mt-2 inline-flex items-center gap-1 text-sm">
          <X size={14} aria-hidden="true" /> Remove file
        </button>
      )}
      <span id={`${id}-hint`} className="field-hint">
        {hint || defaultHint}
      </span>
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
