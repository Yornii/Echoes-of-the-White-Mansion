export interface ExtractedImageMeta {
  aspectRatio: number;
  dominantColor: string;
  previewUrl: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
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
      resolve({ aspectRatio: 1, dominantColor: '#25282c', previewUrl });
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
          let r = 0,
            g = 0,
            b = 0,
            count = 0;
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

      resolve({ aspectRatio, dominantColor, previewUrl });
    };
    img.onerror = () => {
      resolve({ aspectRatio: 1, dominantColor: '#d9d5ce', previewUrl });
    };
    img.src = previewUrl;
  });
}

/**
 * Requests a short-lived presigned PUT URL from /api/upload-url and uploads
 * the binary directly to Cloudflare R2.
 */
export async function uploadFileToR2(
  file: File,
  accessToken: string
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
