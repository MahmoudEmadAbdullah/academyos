const MAX_SIDE = 2600;
const SHRINK_ABOVE_BYTES = 2.5 * 1024 * 1024;

export async function prepareScanFile(file: File): Promise<{ body: Blob; mimetype: string; name: string }> {
  const mimetype = file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "");
  if (!mimetype.startsWith("image/") || file.size <= SHRINK_ABOVE_BYTES || typeof createImageBitmap !== "function") {
    return { body: file, mimetype, name: file.name };
  }

  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    return blob && blob.size < file.size ? { body: blob, mimetype: "image/jpeg", name: file.name } : { body: file, mimetype, name: file.name };
  } catch {
    return { body: file, mimetype, name: file.name };
  }
}
