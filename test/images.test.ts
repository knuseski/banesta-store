import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  imagePathname,
  MAX_IMAGE_BYTES,
  rejectUpload,
  UPLOAD_CONTENT_TYPE
} from '@/lib/image-rules';

test('the pathname is keyed by product, so one product cannot overwrite another', () => {
  const at = new Date('2026-12-30T12:00:00Z');
  assert.equal(imagePathname(2536, at), `products/2536/${at.getTime()}.webp`);
  assert.notEqual(imagePathname(1, at), imagePathname(2, at));
});

test('the pathname carries no part of the product name', () => {
  // Their ERP names contain slashes and quotes, as in 'ПЕ ОГРЛИЦА Ф 25Х3/4"', which would make a
  // path that is wrong at best and traversing at worst.
  const path = imagePathname(821);
  assert.match(path, /^products\/821\/\d+\.webp$/);
});

test('only WebP is accepted, because that is what the browser sends', () => {
  assert.equal(rejectUpload(1000, UPLOAD_CONTENT_TYPE), null);
  assert.match(String(rejectUpload(1000, 'image/jpeg')), /image\/webp/);
  assert.match(String(rejectUpload(1000, 'application/pdf')), /image\/webp/);
});

test('an empty file is refused rather than stored', () => {
  assert.match(String(rejectUpload(0, UPLOAD_CONTENT_TYPE)), /Празна/);
});

test('the size cap stays under the function body limit', () => {
  assert.equal(rejectUpload(MAX_IMAGE_BYTES, UPLOAD_CONTENT_TYPE), null);
  assert.match(String(rejectUpload(MAX_IMAGE_BYTES + 1, UPLOAD_CONTENT_TYPE)), /преголема/);
  // Vercel refuses a serverless request body over 4.5 MB, and a refusal there is far less legible
  // than ours, so the cap has to sit below it.
  assert.ok(MAX_IMAGE_BYTES < 4.5 * 1024 * 1024);
});
