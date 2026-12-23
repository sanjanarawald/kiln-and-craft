export const NO_PHOTO = '/images/no-photo.svg';

// Photos are saved in the database or browser, so shrink them before keeping them.
export async function resizePhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.fillStyle = '#ffffff'; // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.72);
}

// Returns the photos that could be read, skipping anything that is not an image.
export async function resizePhotos(files: File[]): Promise<string[]> {
  const results = await Promise.allSettled(files.map(resizePhoto));
  return results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
}
