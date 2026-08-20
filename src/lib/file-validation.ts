/**
 * File upload validation foundation.
 *
 * Upload functionality is NOT implemented in this build. This module defines
 * the first (client-side) validation layer only, so later builds have a single
 * place to extend.
 *
 * Required architecture for future builds:
 *  1. Browser  — cheap checks only (extension, declared MIME type, size).
 *                Never treated as a security boundary.
 *  2. Server   — re-validate everything, read the file's real magic bytes,
 *                reject archives/executables and MIME/extension mismatches.
 *  3. Python   — INTEGRATION POINT: deeper inspection and sanitisation
 *                (malware scan, PDF/Office macro stripping, image re-encode).
 *                The application server calls this service and only persists
 *                files it returns as clean.
 *  4. S3       — the only permanent home for documents and images. The
 *                application server must never keep uploads on local disk.
 */

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const ALLOWED_UPLOAD_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "pdf"] as const;

/** Blocked outright, even if the declared MIME type looks harmless. */
export const BLOCKED_UPLOAD_EXTENSIONS = [
  "exe",
  "msi",
  "bat",
  "cmd",
  "sh",
  "js",
  "jar",
  "app",
  "dll",
  "zip",
  "rar",
  "7z",
  "tar",
  "gz",
  "iso",
  "dmg",
] as const;

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type FileCheckResult = { ok: true } | { ok: false; message: string };

function extensionOf(name: string): string {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? (parts.pop() ?? "") : "";
}

/** First-layer check. The server must repeat and deepen these checks. */
export function checkFileBeforeUpload(file: File): FileCheckResult {
  const extension = extensionOf(file.name);

  if (file.size === 0) {
    return { ok: false, message: "That file is empty. Choose a different file." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: "That file is larger than 10 MB. Upload a smaller file." };
  }
  if ((BLOCKED_UPLOAD_EXTENSIONS as readonly string[]).includes(extension)) {
    return { ok: false, message: "That file type is not allowed. Upload a JPG, PNG, WEBP or PDF." };
  }
  if (!(ALLOWED_UPLOAD_EXTENSIONS as readonly string[]).includes(extension)) {
    return { ok: false, message: "Only JPG, PNG, WEBP and PDF files can be uploaded." };
  }
  if (!(ALLOWED_UPLOAD_MIME_TYPES as readonly string[]).includes(file.type)) {
    return {
      ok: false,
      message: "The file name and file contents do not match. Upload the original file again.",
    };
  }
  return { ok: true };
}
