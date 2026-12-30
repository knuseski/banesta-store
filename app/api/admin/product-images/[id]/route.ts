import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { del } from '@vercel/blob';
import { getAdminUser } from '@/lib/session';
import { deleteProductImage } from '@/lib/images';

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdminUser())) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const imageId = Number(id);
  if (!Number.isInteger(imageId) || imageId <= 0) {
    return NextResponse.json({ error: 'invalid image id' }, { status: 400 });
  }

  const image = await deleteProductImage(imageId);
  if (!image) {
    return NextResponse.json({ error: 'unknown image' }, { status: 404 });
  }

  // The row is already gone, so a failure here leaves a file nobody links to rather than a broken
  // image on the page. Worth reporting, not worth refusing the delete over.
  try {
    await del(image.url);
  } catch (error) {
    console.error('product image removed from the database but not from storage', image.url, error);
  }

  revalidatePath('/');
  revalidatePath(`/proizvod/${image.productId}`);
  return NextResponse.json({ id: imageId });
}
