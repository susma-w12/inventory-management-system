import type {
  ProductStatus,
  RecordStatus,
  VariantStatus,
} from "@/generated/prisma/enums";
import { recordPlatformAuditLog } from "@/lib/platform-admin/audit";
import { prisma } from "@/lib/prisma";

export interface CatalogActionResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface CatalogCategoryItem {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  description: string | null;
  status: RecordStatus;
  productCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogVariantUnitItem {
  id: string;
  variantId: string;
  unitName: string;
  factorToBase: number;
}

export interface CatalogVariantItem {
  id: string;
  organizationId: string;
  productId: string;
  skuCode: string;
  variantName: string;
  sizeValue: number | null;
  sizeUnit: string | null;
  barcode: string | null;
  baseUnit: string;
  shelfLifeDays: number | null;
  mrp: number | null;
  tradePrice: number | null;
  taxCode: string | null;
  status: VariantStatus;
  units: CatalogVariantUnitItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CatalogProductItem {
  id: string;
  organizationId: string;
  categoryId: string | null;
  categoryName: string;
  name: string;
  brand: string;
  tracksBatch: boolean;
  tracksExpiry: boolean;
  status: ProductStatus;
  variants: CatalogVariantItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CategoryMutationPayload {
  name: string;
  code: string;
  description?: string | null;
  status?: RecordStatus;
}

export interface ProductMutationPayload {
  name: string;
  brand: string;
  categoryId: string | null;
  tracksBatch: boolean;
  tracksExpiry: boolean;
  status: ProductStatus;
}

export interface VariantMutationPayload {
  productId: string;
  variantName: string;
  skuCode: string;
  barcode?: string | null;
  baseUnit: string;
  caseUnitName: string;
  factorToBase: number | string;
  sizeValue?: number | string | null;
  sizeUnit?: string | null;
  shelfLifeDays?: number | string | null;
  mrp?: number | string | null;
  tradePrice?: number | string | null;
  status: VariantStatus;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE_REGEX = /^[A-Z0-9_-]{2,40}$/;

function toNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function serializeCategory(row: {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  description: string | null;
  status: RecordStatus;
  createdAt: Date;
  updatedAt: Date;
  _count?: { products: number };
}): CatalogCategoryItem {
  return {
    id: row.id,
    organizationId: row.organizationId,
    code: row.code,
    name: row.name,
    description: row.description,
    status: row.status,
    productCount: row._count?.products ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeVariant(row: {
  id: string;
  organizationId: string;
  productId: string;
  skuCode: string;
  variantName: string;
  sizeValue: { toString(): string } | number | null;
  sizeUnit: string | null;
  barcode: string | null;
  baseUnit: string;
  shelfLifeDays: number | null;
  mrp: { toString(): string } | number | null;
  tradePrice: { toString(): string } | number | null;
  taxCode: string | null;
  status: VariantStatus;
  createdAt: Date;
  updatedAt: Date;
  units: Array<{
    id: string;
    variantId: string;
    unitName: string;
    factorToBase: number;
  }>;
}): CatalogVariantItem {
  return {
    id: row.id,
    organizationId: row.organizationId,
    productId: row.productId,
    skuCode: row.skuCode,
    variantName: row.variantName,
    sizeValue: row.sizeValue !== null ? Number(row.sizeValue.toString()) : null,
    sizeUnit: row.sizeUnit,
    barcode: row.barcode,
    baseUnit: row.baseUnit,
    shelfLifeDays: row.shelfLifeDays,
    mrp: row.mrp !== null ? Number(row.mrp.toString()) : null,
    tradePrice:
      row.tradePrice !== null ? Number(row.tradePrice.toString()) : null,
    taxCode: row.taxCode,
    status: row.status,
    units: row.units.map((u) => ({
      id: u.id,
      variantId: u.variantId,
      unitName: u.unitName,
      factorToBase: u.factorToBase,
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeProduct(row: {
  id: string;
  organizationId: string;
  categoryId: string | null;
  name: string;
  brand: string;
  tracksBatch: boolean;
  tracksExpiry: boolean;
  status: ProductStatus;
  createdAt: Date;
  updatedAt: Date;
  category: { id: string; name: string } | null;
  variants: Array<Parameters<typeof serializeVariant>[0]>;
}): CatalogProductItem {
  return {
    id: row.id,
    organizationId: row.organizationId,
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? "Uncategorized",
    name: row.name,
    brand: row.brand,
    tracksBatch: row.tracksBatch,
    tracksExpiry: row.tracksExpiry,
    status: row.status,
    variants: row.variants.map(serializeVariant),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getCompanyCatalogData(organizationId: string): Promise<{
  categories: CatalogCategoryItem[];
  products: CatalogProductItem[];
}> {
  const [categoryRows, productRows] = await Promise.all([
    prisma.category.findMany({
      where: { organizationId },
      include: { _count: { select: { products: true } } },
      orderBy: [{ status: "asc" }, { name: "asc" }],
    }),
    prisma.product.findMany({
      where: { organizationId },
      include: {
        category: { select: { id: true, name: true } },
        variants: {
          include: {
            units: { orderBy: { createdAt: "asc" } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return {
    categories: categoryRows.map(serializeCategory),
    products: productRows.map(serializeProduct),
  };
}

function validateCategoryInput(payload: CategoryMutationPayload):
  | {
      ok: true;
      data: {
        name: string;
        code: string;
        description: string | null;
        status: RecordStatus;
      };
    }
  | { ok: false; error: string } {
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: "Category Name must be 2–80 characters." };
  }

  const code =
    typeof payload.code === "string" ? payload.code.trim().toUpperCase() : "";
  if (!CODE_REGEX.test(code)) {
    return {
      ok: false,
      error:
        "Category Code must be 2–40 characters using letters, numbers, hyphens, or underscores.",
    };
  }

  const description =
    typeof payload.description === "string" ? payload.description.trim() : "";
  if (description.length > 300) {
    return { ok: false, error: "Description must be 300 characters or fewer." };
  }

  const status: RecordStatus =
    payload.status === "INACTIVE" ? "INACTIVE" : "ACTIVE";

  return {
    ok: true,
    data: {
      name,
      code,
      description: description || null,
      status,
    },
  };
}

export async function createCompanyCategory(params: {
  actorUserId: string;
  organizationId: string;
  payload: CategoryMutationPayload;
}): Promise<CatalogActionResult<CatalogCategoryItem>> {
  const validated = validateCategoryInput(params.payload);
  if (!validated.ok) return { ok: false, error: validated.error };

  const duplicate = await prisma.category.findUnique({
    where: {
      organizationId_code: {
        organizationId: params.organizationId,
        code: validated.data.code,
      },
    },
    select: { id: true },
  });

  if (duplicate) {
    return {
      ok: false,
      error: `Category code "${validated.data.code}" already exists.`,
    };
  }

  const created = await prisma.category.create({
    data: {
      organizationId: params.organizationId,
      code: validated.data.code,
      name: validated.data.name,
      description: validated.data.description,
      status: validated.data.status,
    },
    include: { _count: { select: { products: true } } },
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "CATEGORY_CREATED",
    entityType: "Category",
    entityId: created.id,
    metadata: { code: created.code, name: created.name },
  });

  return { ok: true, data: serializeCategory(created) };
}

export async function updateCompanyCategory(params: {
  actorUserId: string;
  organizationId: string;
  categoryId: string;
  payload: CategoryMutationPayload;
}): Promise<CatalogActionResult<CatalogCategoryItem>> {
  if (!UUID_REGEX.test(params.categoryId)) {
    return { ok: false, error: "Invalid category ID." };
  }

  const existing = await prisma.category.findFirst({
    where: { id: params.categoryId, organizationId: params.organizationId },
    select: { id: true, code: true, name: true, status: true },
  });

  if (!existing) {
    return { ok: false, error: "Category not found." };
  }

  const validated = validateCategoryInput(params.payload);
  if (!validated.ok) return { ok: false, error: validated.error };

  if (validated.data.code !== existing.code) {
    const duplicate = await prisma.category.findUnique({
      where: {
        organizationId_code: {
          organizationId: params.organizationId,
          code: validated.data.code,
        },
      },
      select: { id: true },
    });
    if (duplicate) {
      return {
        ok: false,
        error: `Category code "${validated.data.code}" already exists.`,
      };
    }
  }

  const updated = await prisma.category.update({
    where: { id: existing.id },
    data: validated.data,
    include: { _count: { select: { products: true } } },
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "CATEGORY_UPDATED",
    entityType: "Category",
    entityId: updated.id,
    metadata: { code: updated.code, name: updated.name, status: updated.status },
  });

  return { ok: true, data: serializeCategory(updated) };
}

function validateProductInput(payload: ProductMutationPayload):
  | {
      ok: true;
      data: {
        name: string;
        brand: string;
        categoryId: string | null;
        tracksBatch: boolean;
        tracksExpiry: boolean;
        status: ProductStatus;
      };
    }
  | { ok: false; error: string } {
  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  if (name.length < 2 || name.length > 120) {
    return { ok: false, error: "Product Name must be 2–120 characters." };
  }

  const brand = typeof payload.brand === "string" ? payload.brand.trim() : "";
  if (brand.length < 2 || brand.length > 80) {
    return { ok: false, error: "Brand must be 2–80 characters." };
  }

  const categoryId =
    typeof payload.categoryId === "string" && payload.categoryId.trim() !== ""
      ? payload.categoryId.trim()
      : null;

  if (categoryId && !UUID_REGEX.test(categoryId)) {
    return { ok: false, error: "Invalid category selection." };
  }

  const validStatuses: ProductStatus[] = [
    "DRAFT",
    "ACTIVE",
    "DISCONTINUED",
    "ARCHIVED",
  ];
  if (!validStatuses.includes(payload.status)) {
    return { ok: false, error: "Invalid product status." };
  }

  return {
    ok: true,
    data: {
      name,
      brand,
      categoryId,
      tracksBatch: Boolean(payload.tracksBatch),
      tracksExpiry: Boolean(payload.tracksBatch && payload.tracksExpiry),
      status: payload.status,
    },
  };
}

export async function createCompanyProduct(params: {
  actorUserId: string;
  organizationId: string;
  payload: ProductMutationPayload;
}): Promise<CatalogActionResult<CatalogProductItem>> {
  const validated = validateProductInput(params.payload);
  if (!validated.ok) return { ok: false, error: validated.error };

  if (validated.data.categoryId) {
    const cat = await prisma.category.findFirst({
      where: {
        id: validated.data.categoryId,
        organizationId: params.organizationId,
      },
      select: { id: true },
    });
    if (!cat) {
      return { ok: false, error: "Selected category was not found." };
    }
  }

  const created = await prisma.product.create({
    data: {
      organizationId: params.organizationId,
      categoryId: validated.data.categoryId,
      name: validated.data.name,
      brand: validated.data.brand,
      tracksBatch: validated.data.tracksBatch,
      tracksExpiry: validated.data.tracksExpiry,
      status: validated.data.status,
    },
    include: {
      category: { select: { id: true, name: true } },
      variants: { include: { units: true } },
    },
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "PRODUCT_CREATED",
    entityType: "Product",
    entityId: created.id,
    metadata: { name: created.name, brand: created.brand, status: created.status },
  });

  return { ok: true, data: serializeProduct(created) };
}

export async function updateCompanyProduct(params: {
  actorUserId: string;
  organizationId: string;
  productId: string;
  payload: ProductMutationPayload;
}): Promise<CatalogActionResult<CatalogProductItem>> {
  if (!UUID_REGEX.test(params.productId)) {
    return { ok: false, error: "Invalid product ID." };
  }

  const existing = await prisma.product.findFirst({
    where: { id: params.productId, organizationId: params.organizationId },
    select: { id: true, status: true },
  });

  if (!existing) {
    return { ok: false, error: "Product not found." };
  }

  const validated = validateProductInput(params.payload);
  if (!validated.ok) return { ok: false, error: validated.error };

  if (validated.data.categoryId) {
    const cat = await prisma.category.findFirst({
      where: {
        id: validated.data.categoryId,
        organizationId: params.organizationId,
      },
      select: { id: true },
    });
    if (!cat) {
      return { ok: false, error: "Selected category was not found." };
    }
  }

  const updated = await prisma.product.update({
    where: { id: existing.id },
    data: {
      categoryId: validated.data.categoryId,
      name: validated.data.name,
      brand: validated.data.brand,
      tracksBatch: validated.data.tracksBatch,
      tracksExpiry: validated.data.tracksExpiry,
      status: validated.data.status,
    },
    include: {
      category: { select: { id: true, name: true } },
      variants: {
        include: { units: { orderBy: { createdAt: "asc" } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "PRODUCT_UPDATED",
    entityType: "Product",
    entityId: updated.id,
    metadata: { name: updated.name, brand: updated.brand, status: updated.status },
  });

  return { ok: true, data: serializeProduct(updated) };
}

export async function setCompanyProductStatus(params: {
  actorUserId: string;
  organizationId: string;
  productId: string;
  nextStatus: ProductStatus;
}): Promise<CatalogActionResult<CatalogProductItem>> {
  if (!UUID_REGEX.test(params.productId)) {
    return { ok: false, error: "Invalid product ID." };
  }

  const validStatuses: ProductStatus[] = [
    "DRAFT",
    "ACTIVE",
    "DISCONTINUED",
    "ARCHIVED",
  ];
  if (!validStatuses.includes(params.nextStatus)) {
    return { ok: false, error: "Invalid product status." };
  }

  const existing = await prisma.product.findFirst({
    where: { id: params.productId, organizationId: params.organizationId },
    select: { id: true, status: true, name: true },
  });

  if (!existing) {
    return { ok: false, error: "Product not found." };
  }

  const updated = await prisma.product.update({
    where: { id: existing.id },
    data: { status: params.nextStatus },
    include: {
      category: { select: { id: true, name: true } },
      variants: {
        include: { units: { orderBy: { createdAt: "asc" } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "PRODUCT_STATUS_UPDATED",
    entityType: "Product",
    entityId: updated.id,
    metadata: {
      name: updated.name,
      previousStatus: existing.status,
      nextStatus: updated.status,
    },
  });

  return { ok: true, data: serializeProduct(updated) };
}

function validateVariantInput(payload: VariantMutationPayload):
  | {
      ok: true;
      data: {
        productId: string;
        variantName: string;
        skuCode: string;
        barcode: string | null;
        baseUnit: string;
        caseUnitName: string;
        factorToBase: number;
        sizeValue: number | null;
        sizeUnit: string | null;
        shelfLifeDays: number | null;
        mrp: number | null;
        tradePrice: number | null;
        status: VariantStatus;
      };
    }
  | { ok: false; error: string } {
  if (!UUID_REGEX.test(payload.productId)) {
    return { ok: false, error: "Invalid parent product." };
  }

  const variantName =
    typeof payload.variantName === "string" ? payload.variantName.trim() : "";
  if (variantName.length < 2 || variantName.length > 120) {
    return { ok: false, error: "Variant Name must be 2–120 characters." };
  }

  const skuCode =
    typeof payload.skuCode === "string"
      ? payload.skuCode.trim().toUpperCase()
      : "";
  if (!CODE_REGEX.test(skuCode)) {
    return {
      ok: false,
      error:
        "SKU Code must be 2–40 characters using letters, numbers, hyphens, or underscores.",
    };
  }

  const barcode =
    typeof payload.barcode === "string" && payload.barcode.trim() !== ""
      ? payload.barcode.trim()
      : null;
  if (barcode && barcode.length > 64) {
    return { ok: false, error: "Barcode must be 64 characters or fewer." };
  }

  const baseUnit =
    typeof payload.baseUnit === "string"
      ? payload.baseUnit.trim().toLowerCase()
      : "";
  if (baseUnit.length < 1 || baseUnit.length > 30) {
    return { ok: false, error: "Base Unit is required." };
  }

  const caseUnitName =
    typeof payload.caseUnitName === "string" && payload.caseUnitName.trim() !== ""
      ? payload.caseUnitName.trim()
      : "Case";
  if (caseUnitName.length > 30) {
    return { ok: false, error: "Outer Pack Unit Name must be 30 characters or fewer." };
  }

  const factorToBase = Number(payload.factorToBase);
  if (!Number.isInteger(factorToBase) || factorToBase < 1 || factorToBase > 100000) {
    return {
      ok: false,
      error: "Units Per Case (Factor) must be a whole number between 1 and 100,000.",
    };
  }

  const sizeValue = toNullableNumber(payload.sizeValue);
  if (sizeValue !== null && sizeValue <= 0) {
    return { ok: false, error: "Pack size value must be greater than 0." };
  }

  const sizeUnit =
    typeof payload.sizeUnit === "string" && payload.sizeUnit.trim() !== ""
      ? payload.sizeUnit.trim()
      : null;

  const shelfLifeRaw = toNullableNumber(payload.shelfLifeDays);
  if (
    shelfLifeRaw !== null &&
    (!Number.isInteger(shelfLifeRaw) || shelfLifeRaw < 1 || shelfLifeRaw > 36500)
  ) {
    return {
      ok: false,
      error: "Shelf Life must be a whole number of days between 1 and 36,500.",
    };
  }

  const mrp = toNullableNumber(payload.mrp);
  if (mrp !== null && mrp < 0) {
    return { ok: false, error: "MRP cannot be negative." };
  }

  const tradePrice = toNullableNumber(payload.tradePrice);
  if (tradePrice !== null && tradePrice < 0) {
    return { ok: false, error: "Trade Price cannot be negative." };
  }

  const validStatuses: VariantStatus[] = ["ACTIVE", "DISCONTINUED", "ARCHIVED"];
  if (!validStatuses.includes(payload.status)) {
    return { ok: false, error: "Invalid variant status." };
  }

  return {
    ok: true,
    data: {
      productId: payload.productId,
      variantName,
      skuCode,
      barcode,
      baseUnit,
      caseUnitName,
      factorToBase,
      sizeValue,
      sizeUnit,
      shelfLifeDays: shelfLifeRaw,
      mrp,
      tradePrice,
      status: payload.status,
    },
  };
}

export async function createCompanyVariant(params: {
  actorUserId: string;
  organizationId: string;
  payload: VariantMutationPayload;
}): Promise<CatalogActionResult<CatalogVariantItem>> {
  const validated = validateVariantInput(params.payload);
  if (!validated.ok) return { ok: false, error: validated.error };

  const parentProduct = await prisma.product.findFirst({
    where: {
      id: validated.data.productId,
      organizationId: params.organizationId,
    },
    select: { id: true },
  });

  if (!parentProduct) {
    return { ok: false, error: "Parent product not found." };
  }

  const duplicateSku = await prisma.productVariant.findUnique({
    where: {
      organizationId_skuCode: {
        organizationId: params.organizationId,
        skuCode: validated.data.skuCode,
      },
    },
    select: { id: true },
  });

  if (duplicateSku) {
    return {
      ok: false,
      error: `SKU code "${validated.data.skuCode}" already exists in your catalog.`,
    };
  }

  const baseUnitExists = await prisma.unitOfMeasurement.findFirst({
    where: {
      organizationId: params.organizationId,
      symbol: validated.data.baseUnit,
      isActive: true,
    },
    select: { id: true },
  });

  if (!baseUnitExists) {
    return {
      ok: false,
      error:
        "Select a Base Unit from your Units of Measurement list. Add or activate the unit first if it is missing.",
    };
  }

  const created = await prisma.$transaction(async (tx) => {
    const variant = await tx.productVariant.create({
      data: {
        organizationId: params.organizationId,
        productId: parentProduct.id,
        skuCode: validated.data.skuCode,
        variantName: validated.data.variantName,
        barcode: validated.data.barcode,
        baseUnit: validated.data.baseUnit,
        sizeValue: validated.data.sizeValue,
        sizeUnit: validated.data.sizeUnit,
        shelfLifeDays: validated.data.shelfLifeDays,
        mrp: validated.data.mrp,
        tradePrice: validated.data.tradePrice,
        status: validated.data.status,
      },
    });

    await tx.variantUnit.create({
      data: {
        variantId: variant.id,
        unitName: validated.data.caseUnitName,
        factorToBase: validated.data.factorToBase,
      },
    });

    return tx.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
      include: { units: { orderBy: { createdAt: "asc" } } },
    });
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "VARIANT_CREATED",
    entityType: "ProductVariant",
    entityId: created.id,
    metadata: {
      productId: created.productId,
      skuCode: created.skuCode,
      variantName: created.variantName,
      status: created.status,
    },
  });

  return { ok: true, data: serializeVariant(created) };
}

export async function updateCompanyVariant(params: {
  actorUserId: string;
  organizationId: string;
  variantId: string;
  payload: VariantMutationPayload;
}): Promise<CatalogActionResult<CatalogVariantItem>> {
  if (!UUID_REGEX.test(params.variantId)) {
    return { ok: false, error: "Invalid variant ID." };
  }

  const existing = await prisma.productVariant.findFirst({
    where: { id: params.variantId, organizationId: params.organizationId },
    include: { units: { orderBy: { createdAt: "asc" } } },
  });

  if (!existing) {
    return { ok: false, error: "Product variant not found." };
  }

  const validated = validateVariantInput({
    ...params.payload,
    productId: existing.productId,
  });
  if (!validated.ok) return { ok: false, error: validated.error };

  if (validated.data.baseUnit !== existing.baseUnit) {
    const baseUnitExists = await prisma.unitOfMeasurement.findFirst({
      where: {
        organizationId: params.organizationId,
        symbol: validated.data.baseUnit,
        isActive: true,
      },
      select: { id: true },
    });

    if (!baseUnitExists) {
      return {
        ok: false,
        error:
          "Select a Base Unit from your Units of Measurement list. Add or activate the unit first if it is missing.",
      };
    }
  }

  if (validated.data.skuCode !== existing.skuCode) {
    const duplicateSku = await prisma.productVariant.findUnique({
      where: {
        organizationId_skuCode: {
          organizationId: params.organizationId,
          skuCode: validated.data.skuCode,
        },
      },
      select: { id: true },
    });

    if (duplicateSku) {
      return {
        ok: false,
        error: `SKU code "${validated.data.skuCode}" already exists in your catalog.`,
      };
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.productVariant.update({
      where: { id: existing.id },
      data: {
        skuCode: validated.data.skuCode,
        variantName: validated.data.variantName,
        barcode: validated.data.barcode,
        baseUnit: validated.data.baseUnit,
        sizeValue: validated.data.sizeValue,
        sizeUnit: validated.data.sizeUnit,
        shelfLifeDays: validated.data.shelfLifeDays,
        mrp: validated.data.mrp,
        tradePrice: validated.data.tradePrice,
        status: validated.data.status,
      },
    });

    const primaryUnit = existing.units[0];
    if (primaryUnit) {
      await tx.variantUnit.update({
        where: { id: primaryUnit.id },
        data: {
          unitName: validated.data.caseUnitName,
          factorToBase: validated.data.factorToBase,
        },
      });
    } else {
      await tx.variantUnit.create({
        data: {
          variantId: existing.id,
          unitName: validated.data.caseUnitName,
          factorToBase: validated.data.factorToBase,
        },
      });
    }

    return tx.productVariant.findUniqueOrThrow({
      where: { id: existing.id },
      include: { units: { orderBy: { createdAt: "asc" } } },
    });
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "VARIANT_UPDATED",
    entityType: "ProductVariant",
    entityId: updated.id,
    metadata: {
      skuCode: updated.skuCode,
      variantName: updated.variantName,
      status: updated.status,
    },
  });

  return { ok: true, data: serializeVariant(updated) };
}

export async function setCompanyVariantStatus(params: {
  actorUserId: string;
  organizationId: string;
  variantId: string;
  nextStatus: VariantStatus;
}): Promise<CatalogActionResult<CatalogVariantItem>> {
  if (!UUID_REGEX.test(params.variantId)) {
    return { ok: false, error: "Invalid variant ID." };
  }

  const validStatuses: VariantStatus[] = ["ACTIVE", "DISCONTINUED", "ARCHIVED"];
  if (!validStatuses.includes(params.nextStatus)) {
    return { ok: false, error: "Invalid variant status." };
  }

  const existing = await prisma.productVariant.findFirst({
    where: { id: params.variantId, organizationId: params.organizationId },
    select: { id: true, status: true, skuCode: true },
  });

  if (!existing) {
    return { ok: false, error: "Product variant not found." };
  }

  const updated = await prisma.productVariant.update({
    where: { id: existing.id },
    data: { status: params.nextStatus },
    include: { units: { orderBy: { createdAt: "asc" } } },
  });

  await recordPlatformAuditLog({
    actorUserId: params.actorUserId,
    organizationId: params.organizationId,
    action: "VARIANT_STATUS_UPDATED",
    entityType: "ProductVariant",
    entityId: updated.id,
    metadata: {
      skuCode: updated.skuCode,
      previousStatus: existing.status,
      nextStatus: updated.status,
    },
  });

  return { ok: true, data: serializeVariant(updated) };
}
