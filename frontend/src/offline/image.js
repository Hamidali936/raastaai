// Shrink phone photos before storing/uploading: saves mobile data and storage.
export async function compressImage(file, maxSide = 1280, quality = 0.8) {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(bitmap, 0, 0, w, h);
    bitmap.close?.();
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (blob && (blob.size < file.size || file.type === "image/png")) {
      return { blob, name: "report.jpg", type: "image/jpeg", compressed: true, from: file.size, to: blob.size };
    }
  } catch {
    /* fall through: use the original file */
  }
  return { blob: file, name: file.name, type: file.type, compressed: false, from: file.size, to: file.size };
}

export const formatBytes = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);
