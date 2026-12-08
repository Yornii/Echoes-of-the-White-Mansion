import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Trash2, Upload, X } from 'lucide-react';
import { CATEGORIES } from '../data/mockData';
import { useI18n } from '../lib/i18n';
import {
  ExtractedImageMeta,
  extractImageMetadata,
  uploadElementMediaToR2,
} from '../lib/imageUtils';
import { supabase } from '../lib/supabase';
import { CosmosElement, UserCollection } from '../types/cosmos';
import { CosmosSelect } from './CosmosSelect';

interface QueuedFile {
  id: string;
  file: File;
  meta: ExtractedImageMeta;
  title: string;
  status: 'ready' | 'uploading' | 'done' | 'error';
  error?: string;
}

interface UploadElementModalProps {
  isOpen: boolean;
  initialFiles?: File[];
  collections: UserCollection[];
  onClose: () => void;
  onUploaded: (elements: CosmosElement[], collectionId: string) => void;
}

const MAX_BATCH_FILES = 12;

export const UploadElementModal: React.FC<UploadElementModalProps> = ({
  isOpen,
  initialFiles,
  collections,
  onClose,
  onUploaded,
}) => {
  const { t, tCategory } = useI18n();
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [category, setCategory] = useState('Interiors');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [targetCollectionId, setTargetCollectionId] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFilesToQueue = async (files: File[]) => {
    const mediaFiles = files
      .filter((f) => f.type.startsWith('image/') || f.type === 'video/mp4')
      .slice(0, MAX_BATCH_FILES);
    if (mediaFiles.length === 0) return;

    setError(null);
    const extracted = await Promise.all(
      mediaFiles.map(async (file) => {
        const meta = await extractImageMetadata(file);
        const cleanTitle =
          file.name
            .replace(/\.[^.]+$/, '')
            .replace(/[-_]+/g, ' ')
            .trim() || 'Pasted image';
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          meta,
          title: cleanTitle,
          status: 'ready' as const,
        };
      })
    );

    setQueue((prev) => [...prev, ...extracted].slice(0, MAX_BATCH_FILES));
  };

  useEffect(() => {
    if (isOpen) {
      setQueue([]);
      setTagsInput('');
      setNotes('');
      setError(null);
      setTargetCollectionId(collections[0]?.id || '');
      if (initialFiles && initialFiles.length > 0) {
        void addFilesToQueue(initialFiles);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialFiles]);

  // Revoke object URLs on unmount/close
  useEffect(() => {
    return () => {
      queue.forEach((item) => {
        if (item.meta.previewUrl) URL.revokeObjectURL(item.meta.previewUrl);
      });
    };
  }, [queue]);

  // Allow Ctrl+V paste directly inside the open modal
  useEffect(() => {
    if (!isOpen) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = Array.from(e.clipboardData?.items || []);
      const files: File[] = [];
      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        void addFilesToQueue(files);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen]);

  if (!isOpen) return null;

  const removeQueuedItem = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((q) => q.id === id);
      if (target?.meta.previewUrl) URL.revokeObjectURL(target.meta.previewUrl);
      return prev.filter((q) => q.id !== id);
    });
  };

  const updateItemTitle = (id: string, title: string) => {
    setQueue((prev) => prev.map((q) => (q.id === id ? { ...q, title } : q)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (queue.length === 0 || uploading) return;
    setUploading(true);
    setError(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token || !session.user) {
        throw new Error('Please sign in to upload elements.');
      }

      const parsedTags = tagsInput
        .split(/[,，\s]+/)
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      const colId = targetCollectionId || collections[0]?.id || '';
      const uploadedElements: CosmosElement[] = [];

      for (const item of queue) {
        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'uploading' } : q))
        );

        try {
          const { imageUrl, thumbUrl, r2Key, thumbR2Key } = await uploadElementMediaToR2(
            item.file,
            session.access_token
          );

          const newId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
          const mediaType = item.file.type.startsWith('video/') ? 'video' : 'image';
          const finalTitle = item.title.trim() || 'Untitled element';

          const { error: insertErr } = await supabase.from('elements').insert({
            id: newId,
            uploader_id: session.user.id,
            title: finalTitle,
            category,
            tags: parsedTags,
            notes: notes.trim(),
            media_type: mediaType,
            image_url: imageUrl,
            thumb_url: thumbUrl,
            r2_key: r2Key,
            thumb_r2_key: thumbR2Key,
            aspect_ratio: item.meta.aspectRatio,
            dominant_color: item.meta.dominantColor,
          });

          if (insertErr) throw insertErr;

          if (colId) {
            await supabase.from('collection_elements').insert({
              collection_id: colId,
              element_id: newId,
            });
          }

          uploadedElements.push({
            id: newId,
            uploaderId: session.user.id,
            title: finalTitle,
            category,
            tags: parsedTags,
            notes: notes.trim(),
            aspectRatio: item.meta.aspectRatio,
            imageUrl,
            thumbUrl,
            r2Key,
            thumbR2Key,
            dominantColor: item.meta.dominantColor,
            mediaType,
            savedCount: colId ? 1 : 0,
            connections: [],
            createdAt: new Date().toISOString(),
          });

          setQueue((prev) =>
            prev.map((q) => (q.id === item.id ? { ...q, status: 'done' } : q))
          );
        } catch (itemErr) {
          const msg = itemErr instanceof Error ? itemErr.message : 'Upload failed';
          setQueue((prev) =>
            prev.map((q) => (q.id === item.id ? { ...q, status: 'error', error: msg } : q))
          );
          throw itemErr;
        }
      }

      if (uploadedElements.length > 0) {
        onUploaded(uploadedElements, colId);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const isSingle = queue.length === 1;
  const singleItem = isSingle ? queue[0] : null;

  return (
    <div
      onClick={() => !uploading && onClose()}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Upload elements"
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: 'var(--shadow-modal)' }}
        className="w-full max-w-[560px] overflow-hidden rounded-[28px] border border-[var(--border-primary)] bg-[var(--bg-popover)]"
      >
        <div className="max-h-[90vh] overflow-y-auto p-7">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-[20px] font-medium text-[var(--text-primary)]">
              {t('upload.title')}
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-tertiary)]">
              {t('upload.subtitle')}
            </p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Dropzone / Queue Preview */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4"
            onChange={(e) => {
              if (e.target.files) void addFilesToQueue(Array.from(e.target.files));
              e.target.value = '';
            }}
            className="hidden"
          />

          {queue.length === 0 ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files) {
                  void addFilesToQueue(Array.from(e.dataTransfer.files));
                }
              }}
              className={`flex h-48 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed transition-colors ${
                isDragging
                  ? 'border-[var(--text-primary)] bg-[var(--bg-elevation)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-input)] hover:bg-[var(--bg-elevation)]'
              }`}
            >
              <Upload className="h-6 w-6 text-[var(--text-tertiary)]" />
              <span className="text-[14px] font-medium text-[var(--text-primary)]">
                {t('upload.dropTitle')}
              </span>
              <span className="text-[12px] text-[var(--text-tertiary)]">
                {t('upload.dropSub')}
              </span>
            </button>
          ) : isSingle && singleItem ? (
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)]">
              {singleItem.file.type.startsWith('video/') ? (
                <video
                  src={singleItem.meta.previewUrl}
                  controls
                  className="max-h-56 w-full object-contain"
                />
              ) : (
                <img
                  src={singleItem.meta.previewUrl}
                  alt="Preview"
                  className="max-h-56 w-full object-contain"
                  style={{ backgroundColor: singleItem.meta.dominantColor }}
                />
              )}
              <div className="flex items-center justify-between border-t border-[var(--border-primary)] bg-[var(--bg-card)] px-3.5 py-2 text-[12px] text-[var(--text-tertiary)]">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: singleItem.meta.dominantColor }}
                  />
                  <span>
                    Ratio {singleItem.meta.aspectRatio} ·{' '}
                    {singleItem.file.size < 1024
                      ? '< 1 KB'
                      : `${(singleItem.file.size / 1024).toFixed(0)} KB`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="font-medium text-[var(--text-primary)] hover:underline"
                  >
                    + Add more
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => removeQueuedItem(singleItem.id)}
                    className="text-rose-500 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-input)] p-3">
              <div className="mb-2.5 flex items-center justify-between text-[12px] text-[var(--text-tertiary)]">
                <span>{queue.length} files queued</span>
                {queue.length < MAX_BATCH_FILES && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="font-medium text-[var(--text-primary)] hover:underline"
                  >
                    + Add more
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {queue.map((item) => (
                  <div
                    key={item.id}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-[var(--border-primary)]"
                    style={{ backgroundColor: item.meta.dominantColor }}
                  >
                    <img
                      src={item.meta.previewUrl}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    {item.status === 'uploading' && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                        <Loader2 className="h-4 w-4 animate-spin text-white" />
                      </div>
                    )}
                    {item.status === 'done' && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                        <Check className="h-5 w-5 text-emerald-400" />
                      </div>
                    )}
                    {!uploading && (
                      <button
                        type="button"
                        onClick={() => removeQueuedItem(item.id)}
                        aria-label="Remove item"
                        className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {isSingle && singleItem && (
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
                {t('upload.fieldTitle')}
              </label>
              <input
                type="text"
                value={singleItem.title}
                onChange={(e) => updateItemTitle(singleItem.id, e.target.value)}
                placeholder="e.g. Sculptural travertine lamp"
                className="h-11 w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-input)] px-4 text-[14px] text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
                {t('upload.fieldCategory')}
              </label>
              <CosmosSelect
                ariaLabel={t('upload.fieldCategory')}
                value={category}
                onChange={setCategory}
                options={CATEGORIES.filter((c) => c !== 'Featured').map((c) => ({
                  value: c,
                  label: tCategory(c),
                }))}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
                {t('upload.fieldCollection')}
              </label>
              <CosmosSelect
                ariaLabel={t('upload.fieldCollection')}
                value={targetCollectionId}
                onChange={setTargetCollectionId}
                options={collections.map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
              {t('upload.fieldTags')}
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="minimal, architecture, warm light"
              className="h-11 w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-input)] px-4 text-[14px] text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[var(--text-secondary)]">
              {t('upload.fieldNotes')}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('upload.notesPlaceholder')}
              className="w-full resize-none rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-input)] px-4 py-2.5 text-[14px] text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-[13px] text-rose-500">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={uploading}
              onClick={onClose}
              className="h-11 rounded-full border border-[var(--border-primary)] px-5 text-[14px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation)] disabled:opacity-40"
            >
              {t('profile.cancel')}
            </button>
            <button
              type="submit"
              disabled={queue.length === 0 || uploading}
              className="flex h-11 items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] px-6 text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {uploading
                  ? t('upload.uploading')
                  : queue.length > 1
                    ? `${t('upload.submitSingle')} (${queue.length})`
                    : t('upload.submitSingle')}
              </span>
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
};
