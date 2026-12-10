// Client-side checks for fast feedback. The backend validates again (it is the source of truth).

export const MAX_UPLOAD_MB = 10;
export const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png"];
export const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png"];
export const ACCEPT_ATTRIBUTE = [...ALLOWED_EXTENSIONS, ...ALLOWED_MIME_TYPES].join(",");

/** Returns an error message, or null if the file looks valid. */
export function validateImageFile(file: File): string | null {
  const name = file.name.toLowerCase();
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((extension) => name.endsWith(extension));
  // Some systems report an empty MIME type; then the extension (and the backend) decide
  const hasAllowedMime = file.type === "" || ALLOWED_MIME_TYPES.includes(file.type);

  if (!hasAllowedExtension || !hasAllowedMime) {
    return "Only JPG, JPEG and PNG images are allowed.";
  }
  if (file.size === 0) {
    return "This file is empty. Please choose another image.";
  }
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    return `Image is too large. Maximum size is ${MAX_UPLOAD_MB} MB.`;
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
