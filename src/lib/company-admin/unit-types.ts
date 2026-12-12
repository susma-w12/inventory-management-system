import type { UnitType } from "@/generated/prisma/enums";

/**
 * Client-safe types and helpers for Units of Measurement.
 * Do not import Prisma or server code here: client components use this file.
 */

export interface UnitActionResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface CatalogUnitItem {
  id: string;
  organizationId: string;
  name: string;
  symbol: string;
  type: UnitType;
  description: string | null;
  isActive: boolean;
  isSystem: boolean;
  variantCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface UnitMutationPayload {
  name: string;
  symbol: string;
  type: UnitType;
  description?: string | null;
  isActive?: boolean;
}

export function formatUnitType(type: UnitType): string {
  switch (type) {
    case "WEIGHT":
      return "Weight";
    case "VOLUME":
      return "Volume";
    case "LENGTH":
      return "Length";
    default:
      return "Count";
  }
}
