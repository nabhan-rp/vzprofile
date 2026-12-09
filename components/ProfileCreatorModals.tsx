'use client';

import React, { useRef, useState } from 'react';
import { ImagePlus, Link2, Upload, X } from 'lucide-react';
import { usePreferences } from './PreferencesContext';
import { CATEGORY_LABELS } from '@/lib/i18n';
import type {
  DirectoryCategory,
  ProfileCollection,
  ProfilePost,
} from '@/lib/types';

function getClientActorId(): string {
  if (typeof window === 'undefined') return 'visitor';
  const key = 'vz_profile_visitor_id';
  try {
    let existing = window.localStorage.getItem(key);
    if (!existing) {
      existing = `vz-${Math.random().toString(36).slice(2, 12)}`;
      window.localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return 'visitor';
  }
}

export function buildClientHeaders(json = false): HeadersInit {
  const headers: Record<string, string> = {
    'X-VZ-Actor-Id': getClientActorId(),
  };
  if (json) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

function mapFriendlyError(code: string | undefined, locale: 'id' | 'en'): string {
  const isId = locale === 'id';
  switch (code) {
    case 'HTTPS_REQUIRED':
      return isId
        ? 'Gunakan tautan gambar yang diawali dengan https://.'
        : 'Please enter an image link starting with https://.';
    case 'HOST_NOT_ALLOWED':
    case 'PORT_NOT_ALLOWED':
    case 'CREDENTIALS_NOT_ALLOWED':
      return isId
        ? 'Tautan gambar tersebut tidak dapat digunakan. Pastikan memakai alamat publik yang valid.'
        : 'This image link cannot be used. Please provide a valid public image address.';
    case 'UNSUPPORTED_IMAGE_FORMAT':
      return isId
        ? 'Format gambar belum didukung. Gunakan JPG, PNG, WebP, atau AVIF.'
        : 'Unsupported image format. Please use JPG, PNG, WebP, or AVIF.';
    case 'FILE_SIZE_EXCEEDED':
      return isId
        ? 'Ukuran gambar melebihi batas maksimal 5 MB.'
        : 'Image exceeds the 5 MB maximum size limit.';
    case 'REMOTE_IMAGE_UNREACHABLE':
    case 'REMOTE_IMAGE_UNAVAILABLE':
    case 'REDIRECTS_NOT_SUPPORTED':
      return isId
        ? 'Gambar dari tautan tersebut tidak dapat dimuat langsung. Coba tautan gambar langsung lainnya atau unggah berkas.'
        : 'Unable to load the image directly from that link. Try a direct image URL or upload a file.';
    case 'RATE_LIMITED':
      return isId
        ? 'Terlalu banyak percobaan dalam waktu singkat. Coba lagi sebentar lagi.'
        : 'Too many requests in a short time. Please try again in a moment.';
    case 'AUTHENTICATION_REQUIRED':
    case 'INVALID_SESSION':
    case 'FORBIDDEN_OWNER_MISMATCH':
      return isId
        ? 'Silakan masuk melalui Akun VZ untuk memperbarui profil ini.'
        : 'Please sign in with your VZ Account to update this profile.';
    default:
      return isId
        ? 'Permintaan belum dapat diproses saat ini. Silakan periksa kembali isian Anda.'
        : 'Could not complete your request right now. Please check your input and try again.';
  }
}

/* ============================================================================
 * 1. Cover Photo Upload Modal (Direct File OR Direct Image Link)
 * ==========================================================================*/
export function CoverPhotoModal({
  slug,
  onClose,
  onCoverUpdated,
}: {
  slug: string;
  onClose: () => void;
  onCoverUpdated: (newCoverUrl: string) => void;
}) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const [mode, setMode] = useState<'url' | 'file'>('url');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'url') {
      if (!imageUrl.trim()) {
        setError(
          isId
            ? 'Masukkan tautan gambar terlebih dahulu.'
            : 'Please enter an image link first.'
        );
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch('/api/v1/media/upload-url', {
          method: 'POST',
          headers: buildClientHeaders(true),
          body: JSON.stringify({
            slug,
            purpose: 'cover',
            imageUrl: imageUrl.trim(),
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          url?: string;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.url) {
          setError(mapFriendlyError(data.error, locale));
          return;
        }
        onCoverUpdated(data.url);
        onClose();
      } catch {
        setError(mapFriendlyError(undefined, locale));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!selectedFile) {
      setError(
        isId
          ? 'Pilih berkas gambar dari perangkat Anda terlebih dahulu.'
          : 'Please choose an image file from your device first.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('slug', slug);
      formData.append('purpose', 'cover');
      formData.append('file', selectedFile);

      const res = await fetch('/api/v1/media/upload', {
        method: 'POST',
        headers: buildClientHeaders(false),
        body: formData,
      });
      const data = (await res.json()) as {
        ok: boolean;
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        setError(mapFriendlyError(data.error, locale));
        return;
      }
      onCoverUpdated(data.url);
      onClose();
    } catch {
      setError(mapFriendlyError(undefined, locale));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cover-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E0E2E0] bg-white p-6 shadow-xl dark:border-[#2E3440] dark:bg-[#1B1F27]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="cover-modal-title"
              className="font-display text-lg font-bold text-[#1F1F1F] dark:text-[#E8EAED]"
            >
              {isId ? 'Ubah Foto Sampul' : 'Change Cover Photo'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#444746] dark:text-[#A8B0BC]">
              {isId
                ? 'Pilih foto dari perangkat atau tempel tautan gambar langsung (maks. 5 MB, JPG/PNG/WebP/AVIF).'
                : 'Choose a photo from your device or paste a direct image link (max 5 MB, JPG/PNG/WebP/AVIF).'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isId ? 'Tutup' : 'Close'}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#444746] hover:bg-[#F0F4F9] dark:text-[#A8B0BC] dark:hover:bg-[#252A34]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="mt-5 flex items-center gap-1 rounded-xl bg-[#F0F4F9] p-1 dark:bg-[#252A34]">
          <button
            type="button"
            onClick={() => {
              setMode('url');
              setError(null);
            }}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'url'
                ? 'bg-white text-[#1F1F1F] shadow-xs dark:bg-[#1B1F27] dark:text-[#E8EAED]'
                : 'text-[#444746] hover:text-[#1F1F1F] dark:text-[#A8B0BC] dark:hover:text-[#E8EAED]'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isId ? 'Dari Tautan Gambar' : 'From Image Link'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('file');
              setError(null);
            }}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'file'
                ? 'bg-white text-[#1F1F1F] shadow-xs dark:bg-[#1B1F27] dark:text-[#E8EAED]'
                : 'text-[#444746] hover:text-[#1F1F1F] dark:text-[#A8B0BC] dark:hover:text-[#E8EAED]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isId ? 'Unggah Berkas' : 'Upload File'}</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {mode === 'url' ? (
            <div>
              <label
                htmlFor="cover-url-input"
                className="block text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED]"
              >
                {isId ? 'Tautan Gambar Langsung (HTTPS)' : 'Direct Image URL (HTTPS)'}
              </label>
              <input
                id="cover-url-input"
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://contoh.com/sampul.jpg"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#747775] bg-white px-3.5 text-sm text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#111318] dark:text-[#E8EAED] dark:focus:border-[#8AB4F8]"
              />
            </div>
          ) : (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="sr-only"
                id="cover-file-input"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#747775] bg-[#F8FAFD] px-4 py-7 text-center transition-colors hover:border-[#0B57D0] dark:border-[#5E6470] dark:bg-[#111318] dark:hover:border-[#8AB4F8]"
              >
                <ImagePlus
                  className="h-6 w-6 text-[#0B57D0] dark:text-[#8AB4F8]"
                  aria-hidden="true"
                />
                <span className="mt-2 text-sm font-medium text-[#1F1F1F] dark:text-[#E8EAED]">
                  {selectedFile
                    ? selectedFile.name
                    : isId
                      ? 'Pilih foto sampul dari perangkat'
                      : 'Choose a cover photo from your device'}
                </span>
                <span className="mt-1 text-xs text-[#444746] dark:text-[#A8B0BC]">
                  JPG, PNG, WebP, AVIF · Maks. 5 MB
                </span>
              </button>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-[#FCE8E6] px-3 py-2 text-xs text-[#B3261E] dark:bg-[#3C1E1E] dark:text-[#F2B8B5]"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-[#747775] px-4 text-sm font-medium text-[#1F1F1F] hover:bg-[#F0F4F9] dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]"
            >
              {isId ? 'Batal' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B57D0] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] disabled:opacity-60 dark:bg-[#8AB4F8] dark:text-[#0B1320]"
            >
              {submitting
                ? isId
                  ? 'Menyimpan...'
                  : 'Saving...'
                : isId
                  ? 'Simpan Sampul'
                  : 'Save Cover'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. New Public Post Modal (with optional File or URL Image Attachment)
 * ==========================================================================*/
export function NewPostModal({
  slug,
  collections,
  onClose,
  onPostCreated,
}: {
  slug: string;
  collections: ProfileCollection[];
  onClose: () => void;
  onPostCreated: (post: ProfilePost) => void;
}) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [collectionId, setCollectionId] = useState(collections[0]?.id || 'col-general');
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoMode, setPhotoMode] = useState<'none' | 'url' | 'file'>('none');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (content.trim().length < 3) {
      setError(
        isId
          ? 'Tulis isi postingan minimal 3 karakter.'
          : 'Please write at least 3 characters for your post.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let mediaKey: string | null = null;

      if (photoMode === 'url' && photoUrl.trim()) {
        const upRes = await fetch('/api/v1/media/upload-url', {
          method: 'POST',
          headers: buildClientHeaders(true),
          body: JSON.stringify({
            slug,
            purpose: 'post',
            imageUrl: photoUrl.trim(),
          }),
        });
        const upData = (await upRes.json()) as {
          ok: boolean;
          key?: string;
          error?: string;
        };
        if (!upRes.ok || !upData.ok || !upData.key) {
          setError(mapFriendlyError(upData.error, locale));
          return;
        }
        mediaKey = upData.key;
      } else if (photoMode === 'file' && photoFile) {
        const fd = new FormData();
        fd.append('slug', slug);
        fd.append('purpose', 'post');
        fd.append('file', photoFile);
        const upRes = await fetch('/api/v1/media/upload', {
          method: 'POST',
          headers: buildClientHeaders(false),
          body: fd,
        });
        const upData = (await upRes.json()) as {
          ok: boolean;
          key?: string;
          error?: string;
        };
        if (!upRes.ok || !upData.ok || !upData.key) {
          setError(mapFriendlyError(upData.error, locale));
          return;
        }
        mediaKey = upData.key;
      }

      const chosenCol = collections.find((c) => c.id === collectionId);
      const res = await fetch('/api/v1/social/posts', {
        method: 'POST',
        headers: buildClientHeaders(true),
        body: JSON.stringify({
          ownerSlug: slug,
          collectionId,
          collectionTitle: chosenCol
            ? isId
              ? chosenCol.title
              : chosenCol.titleEn
            : isId
              ? 'Umum'
              : 'General',
          title: title.trim(),
          content: content.trim(),
          mediaKey,
          mediaAlt: title.trim() || content.trim().slice(0, 80),
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        post?: ProfilePost;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.post) {
        setError(mapFriendlyError(data.error, locale));
        return;
      }

      onPostCreated(data.post);
      onClose();
    } catch {
      setError(mapFriendlyError(undefined, locale));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-post-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#E0E2E0] bg-white p-6 shadow-xl dark:border-[#2E3440] dark:bg-[#1B1F27]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id="new-post-modal-title"
            className="font-display text-lg font-bold text-[#1F1F1F] dark:text-[#E8EAED]"
          >
            {isId ? 'Tulis Postingan Publik' : 'Create Public Post'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isId ? 'Tutup' : 'Close'}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#444746] hover:bg-[#F0F4F9] dark:text-[#A8B0BC] dark:hover:bg-[#252A34]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="post-collection-select"
              className="block text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED]"
            >
              {isId ? 'Koleksi' : 'Collection'}
            </label>
            <select
              id="post-collection-select"
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-[#747775] bg-white px-3 text-sm text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#111318] dark:text-[#E8EAED]"
            >
              {collections.map((col) => (
                <option key={col.id} value={col.id}>
                  {isId ? col.title : col.titleEn}
                </option>
              ))}
              {collections.length === 0 && (
                <option value="col-general">{isId ? 'Umum' : 'General'}</option>
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="post-title-input"
              className="block text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED]"
            >
              {isId ? 'Judul Singkat (Opsional)' : 'Short Title (Optional)'}
            </label>
            <input
              id="post-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={140}
              placeholder={
                isId
                  ? 'Misal: Catatan pembaruan pekan ini'
                  : 'e.g. Notes from this week'
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-[#747775] bg-white px-3.5 text-sm text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#111318] dark:text-[#E8EAED]"
            />
          </div>

          <div>
            <label
              htmlFor="post-content-input"
              className="block text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED]"
            >
              {isId ? 'Isi Postingan' : 'Post Content'}
            </label>
            <textarea
              id="post-content-input"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={2000}
              placeholder={
                isId
                  ? 'Bagikan cerita, catatan, atau pembaruan untuk pengikut Anda...'
                  : 'Share a note, story, or update with your followers...'
              }
              className="mt-1.5 w-full rounded-xl border border-[#747775] bg-white p-3.5 text-sm text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#111318] dark:text-[#E8EAED]"
            />
          </div>

          {/* Optional Photo Attachment */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#444746] dark:text-[#A8B0BC]">
                {isId ? 'Lampirkan Foto:' : 'Attach Photo:'}
              </span>
              <button
                type="button"
                onClick={() => setPhotoMode(photoMode === 'url' ? 'none' : 'url')}
                className={`rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
                  photoMode === 'url'
                    ? 'bg-[#D3E3FD] text-[#0842A0] dark:bg-[#004A77] dark:text-[#D3E3FD]'
                    : 'bg-[#F0F4F9] text-[#1F1F1F] dark:bg-[#252A34] dark:text-[#E8EAED]'
                }`}
              >
                {isId ? 'Tautan Gambar' : 'Image Link'}
              </button>
              <button
                type="button"
                onClick={() => setPhotoMode(photoMode === 'file' ? 'none' : 'file')}
                className={`rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
                  photoMode === 'file'
                    ? 'bg-[#D3E3FD] text-[#0842A0] dark:bg-[#004A77] dark:text-[#D3E3FD]'
                    : 'bg-[#F0F4F9] text-[#1F1F1F] dark:bg-[#252A34] dark:text-[#E8EAED]'
                }`}
              >
                {isId ? 'Unggah Berkas' : 'Upload File'}
              </button>
            </div>

            {photoMode === 'url' && (
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://contoh.com/foto.webp"
                aria-label={isId ? 'Tautan foto postingan' : 'Post photo link'}
                className="h-10 w-full rounded-xl border border-[#747775] bg-white px-3.5 text-sm text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#111318] dark:text-[#E8EAED]"
              />
            )}

            {photoMode === 'file' && (
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                aria-label={isId ? 'Pilih foto postingan' : 'Select post photo'}
                className="block w-full text-xs text-[#444746] file:mr-3 file:rounded-lg file:border-0 file:bg-[#F0F4F9] file:px-3 file:py-2 file:text-xs file:font-medium file:text-[#1F1F1F] dark:text-[#A8B0BC] dark:file:bg-[#252A34] dark:file:text-[#E8EAED]"
              />
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-[#FCE8E6] px-3 py-2 text-xs text-[#B3261E] dark:bg-[#3C1E1E] dark:text-[#F2B8B5]"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-[#747775] px-4 text-sm font-medium text-[#1F1F1F] hover:bg-[#F0F4F9] dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]"
            >
              {isId ? 'Batal' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B57D0] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] disabled:opacity-60 dark:bg-[#8AB4F8] dark:text-[#0B1320]"
            >
              {submitting
                ? isId
                  ? 'Menerbitkan...'
                  : 'Publishing...'
                : isId
                  ? 'Terbitkan'
                  : 'Publish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. New Collection Modal
 * ==========================================================================*/
const COLLECTION_CATEGORIES: Array<Exclude<DirectoryCategory, 'all'>> = [
  'creator',
  'technology',
  'culture',
  'education',
  'media',
];

const ACCENT_TONES: Array<{
  value: ProfileCollection['accentTone'];
  labelId: string;
  labelEn: string;
}> = [
  { value: 'cobalt', labelId: 'Biru Kobalt', labelEn: 'Cobalt Blue' },
  { value: 'emerald', labelId: 'Hijau Zamrud', labelEn: 'Emerald' },
  { value: 'amber', labelId: 'Kuning Hangat', labelEn: 'Warm Amber' },
  { value: 'crimson', labelId: 'Merah Marun', labelEn: 'Crimson' },
  { value: 'slate', labelId: 'Abu Minimalis', labelEn: 'Minimal Slate' },
];

export function NewCollectionModal({
  slug,
  onClose,
  onCollectionCreated,
}: {
  slug: string;
  onClose: () => void;
  onCollectionCreated: (collection: ProfileCollection) => void;
}) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] =
    useState<Exclude<DirectoryCategory, 'all'>>('creator');
  const [accentTone, setAccentTone] =
    useState<ProfileCollection['accentTone']>('cobalt');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError(
        isId
          ? 'Masukkan nama koleksi minimal 2 karakter.'
          : 'Please enter a collection title (at least 2 characters).'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/social/collections', {
        method: 'POST',
        headers: buildClientHeaders(true),
        body: JSON.stringify({
          ownerSlug: slug,
          title: title.trim(),
          description: description.trim(),
          category,
          accentTone,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        collection?: ProfileCollection;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.collection) {
        setError(mapFriendlyError(data.error, locale));
        return;
      }

      onCollectionCreated(data.collection);
      onClose();
    } catch {
      setError(mapFriendlyError(undefined, locale));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-collection-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E0E2E0] bg-white p-6 shadow-xl dark:border-[#2E3440] dark:bg-[#1B1F27]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id="new-collection-modal-title"
            className="font-display text-lg font-bold text-[#1F1F1F] dark:text-[#E8EAED]"
          >
            {isId ? 'Buat Koleksi Baru' : 'Create New Collection'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isId ? 'Tutup' : 'Close'}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#444746] hover:bg-[#F0F4F9] dark:text-[#A8B0BC] dark:hover:bg-[#252A34]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="col-title-input"
              className="block text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED]"
            >
              {isId ? 'Nama Koleksi' : 'Collection Name'}
            </label>
            <input
              id="col-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              placeholder={
                isId
                  ? 'Misal: Arsip Fotografi Jalanan'
                  : 'e.g. Street Photography Archive'
              }
              className="mt-1.5 h-10 w-full rounded-xl border border-[#747775] bg-white px-3.5 text-sm text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#111318] dark:text-[#E8EAED]"
            />
          </div>

          <div>
            <label
              htmlFor="col-desc-input"
              className="block text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED]"
            >
              {isId ? 'Deskripsi Singkat' : 'Short Description'}
            </label>
            <textarea
              id="col-desc-input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
              placeholder={
                isId
                  ? 'Jelaskan topik atau kurasi yang akan disimpan dalam koleksi ini...'
                  : 'Describe the theme or stories collected here...'
              }
              className="mt-1.5 w-full rounded-xl border border-[#747775] bg-white p-3 text-sm text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#111318] dark:text-[#E8EAED]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="col-category-select"
                className="block text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED]"
              >
                {isId ? 'Kategori' : 'Category'}
              </label>
              <select
                id="col-category-select"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Exclude<DirectoryCategory, 'all'>)
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-[#747775] bg-white px-2.5 text-xs text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#111318] dark:text-[#E8EAED]"
              >
                {COLLECTION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c][locale]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="col-tone-select"
                className="block text-xs font-medium text-[#1F1F1F] dark:text-[#E8EAED]"
              >
                {isId ? 'Nuansa Sampul' : 'Cover Tone'}
              </label>
              <select
                id="col-tone-select"
                value={accentTone}
                onChange={(e) =>
                  setAccentTone(e.target.value as ProfileCollection['accentTone'])
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-[#747775] bg-white px-2.5 text-xs text-[#1F1F1F] focus:border-[#0B57D0] focus:outline-none dark:border-[#5E6470] dark:bg-[#111318] dark:text-[#E8EAED]"
              >
                {ACCENT_TONES.map((tone) => (
                  <option key={tone.value} value={tone.value}>
                    {isId ? tone.labelId : tone.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-[#FCE8E6] px-3 py-2 text-xs text-[#B3261E] dark:bg-[#3C1E1E] dark:text-[#F2B8B5]"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-[#747775] px-4 text-sm font-medium text-[#1F1F1F] hover:bg-[#F0F4F9] dark:border-[#5E6470] dark:text-[#E8EAED] dark:hover:bg-[#252A34]"
            >
              {isId ? 'Batal' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0B57D0] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0842A0] disabled:opacity-60 dark:bg-[#8AB4F8] dark:text-[#0B1320]"
            >
              {submitting
                ? isId
                  ? 'Membuat...'
                  : 'Creating...'
                : isId
                  ? 'Simpan Koleksi'
                  : 'Save Collection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
