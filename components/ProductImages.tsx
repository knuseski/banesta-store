'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import type { ProductImage } from '@/lib/image-rules';
import { MAX_IMAGE_WIDTH } from '@/lib/image-rules';

// Resizing in the browser rather than on the server keeps a four megapixel phone photo from ever
// crossing the network, which matters twice: Vercel refuses a function body over 4.5 MB, and the
// shop would otherwise serve the full thing to every visitor scrolling a grid of cards.
async function toWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_IMAGE_WIDTH / bitmap.width);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas unavailable');
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.8)
    );
    if (!blob) throw new Error('conversion failed');
    return blob;
  } finally {
    bitmap.close();
  }
}

export function ProductImages({
  productId,
  productName,
  images
}: {
  productId: number;
  productName: string;
  images: ProductImage[];
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function upload(files: FileList) {
    setError(null);
    for (const file of Array.from(files)) {
      setBusy(`Се подготвува ${file.name}…`);
      try {
        const webp = await toWebp(file);
        setBusy(`Се качува ${file.name} (${Math.round(webp.size / 1024)} KB)…`);
        const form = new FormData();
        form.set('productId', String(productId));
        form.set('alt', productName);
        form.set('file', new File([webp], 'image.webp', { type: 'image/webp' }));
        const res = await fetch('/api/admin/product-images', { method: 'POST', body: form });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? `Грешка ${res.status}`);
        }
      } catch (e) {
        setError(`${file.name}: ${e instanceof Error ? e.message : 'не е качена'}`);
        break;
      }
    }
    setBusy(null);
    if (input.current) input.current.value = '';
    startTransition(() => router.refresh());
  }

  async function remove(image: ProductImage) {
    setError(null);
    setBusy('Се брише…');
    try {
      const res = await fetch(`/api/admin/product-images/${image.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Грешка ${res.status}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'не е избришана');
    }
    setBusy(null);
    startTransition(() => router.refresh());
  }

  return (
    <section className="mt-6 rounded-lg border border-dashed border-gray-300 bg-white p-4">
      <h2 className="text-sm font-semibold text-gray-700">Слики за производот</h2>
      <p className="mt-1 text-xs text-gray-500">
        Првата слика е онаа што се прикажува во каталогот. Сликите се намалуваат на{' '}
        {MAX_IMAGE_WIDTH}px и се претвораат во WebP пред качување.
      </p>

      {images.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-3">
          {images.map((image, index) => (
            <li key={image.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.url}
                alt={image.alt ?? productName}
                className="h-24 w-24 rounded border border-gray-200 object-cover"
              />
              {index === 0 && (
                <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[10px] text-white">
                  главна
                </span>
              )}
              <button
                type="button"
                onClick={() => remove(image)}
                disabled={busy !== null}
                className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-red-600 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                title="Избриши ја сликата"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        disabled={busy !== null}
        onChange={(e) => e.target.files?.length && upload(e.target.files)}
        className="mt-3 block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary-700 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-primary-800"
      />

      {busy && <p className="mt-2 text-xs text-gray-500">{busy}</p>}
      {error && <p className="mt-2 text-xs font-medium text-red-700">{error}</p>}
    </section>
  );
}
