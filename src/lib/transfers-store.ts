import { Transfer, TransferLine } from "@/types";
import { MOCK_BATCHES, MOCK_VARIANTS } from "@/lib/mockData";

const TRANSFERS_STORAGE_KEY = "himalayan_fmcg_custom_transfers";
const TRANSFER_LINES_STORAGE_KEY = "himalayan_fmcg_custom_transfer_lines";
const DISPATCH_TOAST_KEY = "himalayan_fmcg_dispatch_toast";

export interface WarehouseBatchStock {
  batchId: string;
  batchCode: string;
  expiryDate: string;
  availableCases: number;
}

/**
 * Deterministic warehouse-level batch stock (in Cases) per Source Warehouse and Variant.
 * Uses MOCK_BATCHES when available and synthesizes a standard production batch otherwise
 * so every SKU in MOCK_VARIANTS is dispatchable with realistic stock validation.
 */
export function getWarehouseBatchesForVariant(
  warehouseId: string,
  variantId: string
): WarehouseBatchStock[] {
  const isCentral = warehouseId === "loc-cen-01";
  const multiplier = isCentral ? 2 : 1;

  const matchingBatches = MOCK_BATCHES.filter(
    (b) => b.Variant_ID === variantId
  );

  if (matchingBatches.length > 0) {
    return matchingBatches.map((b, idx) => {
      const baseCases = idx === 0 ? 120 : 65;
      return {
        batchId: b.Batch_ID,
        batchCode: b.Batch_Code,
        expiryDate: b.Expiry_Date,
        availableCases: baseCases * multiplier,
      };
    });
  }

  // Fallback synthetic batch for variants without explicit entries in MOCK_BATCHES
  const variant = MOCK_VARIANTS.find((v) => v.Variant_ID === variantId);
  const shortSku = (variant?.SKU_Code || "SKU").split("-")[0] || "SKU";
  const variantNum =
    parseInt(variantId.replace(/\D/g, ""), 10) || 1;

  return [
    {
      batchId: `bat-${variantId}-a`,
      batchCode: `BN-${shortSku}-2601`,
      expiryDate: "2027-06-30",
      availableCases: (45 + (variantNum % 5) * 15) * multiplier,
    },
    {
      batchId: `bat-${variantId}-b`,
      batchCode: `BN-${shortSku}-2602`,
      expiryDate: "2027-09-15",
      availableCases: (20 + (variantNum % 4) * 10) * multiplier,
    },
  ];
}

export function saveCreatedDispatch(
  transfer: Transfer,
  lines: TransferLine[],
  toastMessage?: { title: string; description: string }
): void {
  if (typeof window === "undefined") return;
  try {
    const existingTransfers = loadCustomTransfers();
    const existingLines = loadCustomTransferLines();

    window.sessionStorage.setItem(
      TRANSFERS_STORAGE_KEY,
      JSON.stringify([transfer, ...existingTransfers])
    );
    window.sessionStorage.setItem(
      TRANSFER_LINES_STORAGE_KEY,
      JSON.stringify([...lines, ...existingLines])
    );

    if (toastMessage) {
      window.sessionStorage.setItem(
        DISPATCH_TOAST_KEY,
        JSON.stringify(toastMessage)
      );
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function loadCustomTransfers(): Transfer[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(TRANSFERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadCustomTransferLines(): TransferLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(TRANSFER_LINES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function consumeDispatchToast(): {
  title: string;
  description: string;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DISPATCH_TOAST_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(DISPATCH_TOAST_KEY);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
