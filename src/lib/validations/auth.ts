export const NEPAL_PROVINCES = [
  "Koshi Province",
  "Madhesh Province",
  "Bagmati Province",
  "Gandaki Province",
  "Lumbini Province",
  "Karnali Province",
  "Sudurpashchim Province",
] as const;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
] as const;

export const MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPanVat(panVat: string): boolean {
  // Nepal PAN/VAT numbers are 9 digits
  return /^\d{9}$/.test(panVat.trim());
}

export function isValidNepalPhone(phone: string): boolean {
  // Accepts +977-98..., 98..., 01-..., etc. (7 to 15 digits after stripping formatting)
  const digits = phone.replace(/[\s\-()+]/g, "");
  return digits.length >= 7 && digits.length <= 15 && /^\d+$/.test(digits);
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must include at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must include at least one lowercase letter.";
  }
  if (!/\d/.test(password)) {
    return "Password must include at least one number.";
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?`~]/.test(password)) {
    return "Password must include at least one special character.";
  }
  return null;
}

export interface UploadedDocumentMeta {
  docType: "REGISTRATION_CERT" | "PAN_VAT_CERT" | "TAX_CLEARANCE";
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  bucket: string;
  storagePath: string;
  uploadedAt: string;
}
