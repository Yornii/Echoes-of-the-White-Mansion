export interface ExtractedImageMeta {
  aspectRatio: number;
  dominantColor: string;
  previewUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Computes exact natural aspectRatio (width / height) and dominantColor hex
 * on the client before uploading to Cloudflare R2.
 */
export function extractImageMetadata(file: File): Promise<ExtractedImageMeta> {
  return new Promise((resolve) => {
    const previewUrl = URL.createObjectURL(file);

    if (!file.type.startsWith('image/')) {
      resolve({
        aspectRatio: 1,
        dominantColor: '#25282c',
        previewUrl,
        naturalWidth: 0,
        naturalHeight: 0,
      });
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const aspectRatio =
        img.naturalHeight > 0
          ? Number((img.naturalWidth / img.naturalHeight).toFixed(3))
          : 1;

      let dominantColor = '#d9d5ce';
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 24, 24);
          const data = ctx.getImageData(0, 0, 24, 24).data;
          let r = 0;
          let g = 0;
          let b = 0;
          let count = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] < 128) continue;
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count++;
          }
          if (count > 0) {
            dominantColor = rgbToHex(r / count, g / count, b / count);
          }
        }
      } catch {
        // Ignore canvas security fallback
      }

      resolve({
        aspectRatio,
        dominantColor,
        previewUrl,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
      });
    };
    img.onerror = () => {
      resolve({
        aspectRatio: 1,
        dominantColor: '#d9d5ce',
        previewUrl,
        naturalWidth: 0,
        naturalHeight: 0,
      });
    };
    img.src = previewUrl;
  });
}

/**
 * Generates a lightweight WebP thumbnail (maxWidth px) using Canvas for fast Masonry loading.
 * Returns null for GIFs/videos or if canvas conversion is unsupported.
 */
export function generateWebpThumbnail(
  file: File,
  maxWidth = 720,
  quality = 0.82
): Promise<File | null> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const { naturalWidth, naturalHeight } = img;
      if (!naturalWidth || !naturalHeight) {
        resolve(null);
        return;
      }

      // Skip thumbnail if image is already small & lightweight
      if (naturalWidth <= maxWidth && file.size <= 140 * 1024 && file.type === 'image/webp') {
        resolve(null);
        return;
      }

      const scale = Math.min(1, maxWidth / naturalWidth);
      const targetW = Math.max(1, Math.round(naturalWidth * scale));
      const targetH = Math.max(1, Math.round(naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) {
            resolve(null);
            return;
          }
          const base = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${base}-thumb.webp`, { type: 'image/webp' }));
        },
        'image/webp',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

/**
 * Requests a short-lived presigned PUT URL from /api/upload-url and uploads
 * the binary directly to Cloudflare R2.
 */
export async function uploadFileToR2(
  file: File,
  accessToken: string,
  folder: 'elements' | 'avatars' = 'elements'
): Promise<{ publicUrl: string; key: string }> {
  const signRes = await fetch('/api/upload-url', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type,
      sizeBytes: file.size,
      folder,
    }),
  });

  const signJson = (await signRes.json()) as {
    uploadUrl?: string;
    publicUrl?: string;
    key?: string;
    error?: string;
  };

  if (!signRes.ok || !signJson.uploadUrl || !signJson.publicUrl || !signJson.key) {
    throw new Error(signJson.error || 'Failed to get presigned upload URL');
  }

  const putRes = await fetch(signJson.uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type,
    },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error(`Cloudflare R2 upload failed (${putRes.status})`);
  }

  return { publicUrl: signJson.publicUrl, key: signJson.key };
}

/**
 * Uploads both the original media and an auto-generated WebP thumbnail to Cloudflare R2.
 */
export async function uploadElementMediaToR2(
  file: File,
  accessToken: string
): Promise<{
  imageUrl: string;
  thumbUrl: string;
  r2Key: string;
  thumbR2Key: string | null;
}> {
  const thumbFile = await generateWebpThumbnail(file, 720, 0.82);

  if (thumbFile) {
    const [orig, thumb] = await Promise.all([
      uploadFileToR2(file, accessToken, 'elements'),
      uploadFileToR2(thumbFile, accessToken, 'elements'),
    ]);
    return {
      imageUrl: orig.publicUrl,
      thumbUrl: thumb.publicUrl,
      r2Key: orig.key,
      thumbR2Key: thumb.key,
    };
  }

  const orig = await uploadFileToR2(file, accessToken, 'elements');
  return {
    imageUrl: orig.publicUrl,
    thumbUrl: orig.publicUrl,
    r2Key: orig.key,
    thumbR2Key: null,
  };
}

/**
 * Deletes one or more user-owned objects from Cloudflare R2 via /api/delete-object.
 */
export async function deleteR2Objects(keys: (string | null | undefined)[], accessToken: string) {
  const validKeys = keys.filter((k): k is string => Boolean(k));
  if (validKeys.length === 0) return;

  await fetch('/api/delete-object', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ keys: validKeys }),
  });
}
