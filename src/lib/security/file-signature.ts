export type SupportedDocumentMimeType =
  | "application/pdf"
  | "image/jpeg"
  | "image/png";

const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);

export function detectDocumentMimeType(
  buffer: Buffer
): SupportedDocumentMimeType | null {
  if (buffer.length >= PDF_MAGIC.length && buffer.subarray(0, 5).equals(PDF_MAGIC)) {
    return "application/pdf";
  }

  if (buffer.length >= PNG_MAGIC.length && buffer.subarray(0, 8).equals(PNG_MAGIC)) {
    return "image/png";
  }

  if (buffer.length >= JPEG_MAGIC.length && buffer.subarray(0, 3).equals(JPEG_MAGIC)) {
    return "image/jpeg";
  }

  return null;
}

export function validateDocumentContent(
  buffer: Buffer,
  declaredMimeType: string
):
  | { valid: true; detectedMimeType: SupportedDocumentMimeType }
  | { valid: false; error: string } {
  const detectedMimeType = detectDocumentMimeType(buffer);
  if (!detectedMimeType) {
    return {
      valid: false,
      error:
        "File content does not match a valid PDF, JPEG, or PNG signature.",
    };
  }

  if (detectedMimeType !== declaredMimeType) {
    return {
      valid: false,
      error:
        "Uploaded file signature does not match its declared file type.",
    };
  }

  return { valid: true, detectedMimeType };
}
