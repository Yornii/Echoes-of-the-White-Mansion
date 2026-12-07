import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { CATEGORIES } from '../data/mockData';
import {
  ExtractedImageMeta,
  extractImageMetadata,
  uploadFileToR2,
} from '../lib/imageUtils';
import { supabase } from '../lib/supabase';
import { CosmosElement, UserCollection } from '../types/cosmos';

interface UploadElementModalProps {
  isOpen: boolean;
  collections: UserCollection[];
  onClose: () => void;
  onUploaded: (element: CosmosElement, collectionId: string) => void;
}

export const UploadElementModal: React.FC<UploadElementModalProps> = ({
  isOpen,
  collections,
  onClose,
  onUploaded,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<ExtractedImageMeta | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Interiors');
  const [tagsInput, setTagsInput] = useState('');
  const [targetCollectionId, setTargetCollectionId] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setFile(null);
      setMeta(null);
      setTitle('');
      setTagsInput('');
      setError(null);
      setTargetCollectionId(collections[0]?.id || '');
    }
  }, [isOpen, collections]);

  useEffect(() => {
    return () => {
      if (meta?.previewUrl) URL.revokeObjectURL(meta.previewUrl);
    };
  }, [meta]);

  if (!isOpen) return null;

  const handleFileSelected = async (selected: File | null) => {
    if (!selected) return;
    setError(null);
    setFile(selected);
    if (!title) {
      setTitle(selected.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
    }
    const extracted = await extractImageMetadata(selected);
    setMeta(extracted);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !meta) return;
    setUploading(true);
    setError(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token || !session.user) {
        throw new Error('Please sign in to upload elements.');
      }

      // 1. Upload binary directly to Cloudflare R2 via presigned URL
      const { publicUrl } = await uploadFileToR2(file, session.access_token);

      // 2. Insert element record into Supabase PostgreSQL
      const newId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
      const parsedTags = tagsInput
        .split(/[,，\s]+/)
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const mediaType = file.type.startsWith('video/') ? 'video' : 'image';
      const finalTitle = title.trim() || 'Untitled element';

      const { error: insertErr } = await supabase.from('elements').insert({
        id: newId,
        uploader_id: session.user.id,
        title: finalTitle,
        category,
        tags: parsedTags,
        media_type: mediaType,
        image_url: publicUrl,
        aspect_ratio: meta.aspectRatio,
        dominant_color: meta.dominantColor,
      });

      if (insertErr) throw insertErr;

      // 3. Auto-save into selected collection (default: Profile)
      const colId = targetCollectionId || collections[0]?.id;
      if (colId) {
        await supabase.from('collection_elements').insert({
          collection_id: colId,
          element_id: newId,
        });
      }

      const createdElement: CosmosElement = {
        id: newId,
        title: finalTitle,
        category,
        tags: parsedTags,
        aspectRatio: meta.aspectRatio,
        imageUrl: publicUrl,
        dominantColor: meta.dominantColor,
        mediaType,
        savedCount: colId ? 1 : 0,
        connections: [],
      };

      onUploaded(createdElement, colId || '');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Upload element"
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: 'var(--shadow-popover)' }}
        className="animate-cosmos-fade relative w-[460px] max-w-full rounded-3xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-6"
      >
        <div className="flex items-center justify-between">
          <span className="w-8" />
          <h2 className="text-[15px] font-medium text-[var(--text-primary)]">
            Upload element
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-tertiary)] hover:bg-[var(--bg-elevation)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          {/* Dropzone / Preview */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4"
            className="hidden"
            onChange={(e) => void handleFileSelected(e.target.files?.[0] || null)}
          />

          {meta ? (
            <div className="relative flex max-h-[220px] items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] p-2">
              <img
                src={meta.previewUrl}
                alt="Preview"
                className="max-h-[200px] rounded-xl object-contain"
              />
              <div className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] text-white backdrop-blur-sm">
                <span
                  className="h-3 w-3 rounded-full border border-white/40"
                  style={{ backgroundColor: meta.dominantColor }}
                />
                <span>{meta.dominantColor}</span>
                <span>·</span>
                <span>{meta.aspectRatio}:1</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setMeta(null);
                }}
                className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFileSelected(e.dataTransfer.files?.[0] || null);
              }}
              className="flex h-44 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevation)]/60 p-6 text-center transition-colors hover:bg-[var(--bg-elevation)]"
            >
              <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-card)] text-[var(--text-primary)]">
                <Upload className="h-5 w-5" />
              </div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Drop image here or click to browse
              </div>
              <div className="mt-1 text-[12px] text-[var(--text-tertiary)]">
                Direct upload to Cloudflare R2 · JPG, PNG, WebP, AVIF, MP4 (max 20MB)
              </div>
            </button>
          )}

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="h-11 w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-4 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-3.5 text-[13px] text-[var(--text-primary)] focus:outline-none"
            >
              {CATEGORIES.filter((c) => c !== 'Featured').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={targetCollectionId}
              onChange={(e) => setTargetCollectionId(e.target.value)}
              className="h-11 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-3.5 text-[13px] text-[var(--text-primary)] focus:outline-none"
            >
              {collections.map((col) => (
                <option key={col.id} value={col.id}>
                  Save to: {col.name}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="Tags (comma separated, e.g. chair, minimal, oak)"
            className="h-11 w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-elevation)] px-4 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
          />

          {error && (
            <div className="rounded-2xl bg-rose-500/10 px-4 py-2.5 text-[13px] text-rose-500">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={!file || uploading}
            className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--btn-primary-bg)] text-[14px] font-medium text-[var(--btn-primary-text)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{uploading ? 'Uploading to R2…' : 'Upload & Save'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
