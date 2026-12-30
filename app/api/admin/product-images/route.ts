import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { put } from '@vercel/blob';
import { getAdminUser } from '@/lib/session';
import {
  addProductImage,
  imagePathname,
  productExists,
  rejectUpload,
  UPLOAD_CONTENT_TYPE
} from '@/lib/images';

export async function POST(request: Request) {
  // The proxy already blocks this path, so reaching here unauthenticated should be impossible.
  // Checking again anyway keeps the route safe on its own, should the matcher ever be narrowed.
  if (!(await getAdminUser())) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  // Same lesson as DATABASE_URL: say which variable is missing, rather than let the storage client
  // fail with its own wording in a log nobody is reading at the time.
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: 'BLOB_READ_WRITE_TOKEN не е поставен, нема каде да се зачува сликата' },
      { status: 503 }
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'invalid body' }, { status: 400 });
  }

  const productId = Number(form.get('productId'));
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: 'invalid product id' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'no file' }, { status: 400 });
  }
  const refusal = rejectUpload(file.size, file.type);
  if (refusal) {
    return NextResponse.json({ error: refusal }, { status: 400 });
  }

  // A row in product_images pointing at a product the sync has retired would be invisible and
  // unreachable, so refuse before anything reaches storage.
  if (!(await productExists(productId))) {
    return NextResponse.json({ error: 'unknown product' }, { status: 404 });
  }

  const altRaw = form.get('alt');
  const alt = typeof altRaw === 'string' && altRaw.trim() !== '' ? altRaw.trim() : null;

  // Storage is a third party and fails for its own reasons — a wrong token, a store that was
  // deleted, a bad minute at Vercel. Pass its words on rather than let the page show a blank 500,
  // and write nothing to the database, so no row ends up pointing at a file that was never stored.
  let url: string;
  try {
    const blob = await put(imagePathname(productId), file, {
      access: 'public',
      addRandomSuffix: true,
      contentType: UPLOAD_CONTENT_TYPE
    });
    url = blob.url;
  } catch (error) {
    console.error('product image upload failed', error);
    const detail = error instanceof Error ? error.message : 'непозната грешка';
    return NextResponse.json({ error: `Сликата не е зачувана: ${detail}` }, { status: 502 });
  }

  const image = await addProductImage(productId, url, alt);
  revalidatePath('/');
  revalidatePath(`/proizvod/${productId}`);
  return NextResponse.json(image, { status: 201 });
}
