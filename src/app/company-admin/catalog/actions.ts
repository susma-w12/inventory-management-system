"use server";

import { revalidatePath } from "next/cache";
import type { ProductStatus, VariantStatus } from "@/generated/prisma/enums";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";
import {
  createCompanyCategory,
  createCompanyProduct,
  createCompanyVariant,
  setCompanyProductStatus,
  setCompanyVariantStatus,
  updateCompanyCategory,
  updateCompanyProduct,
  updateCompanyVariant,
  type CatalogActionResult,
  type CatalogCategoryItem,
  type CatalogProductItem,
  type CatalogVariantItem,
  type CategoryMutationPayload,
  type ProductMutationPayload,
  type VariantMutationPayload,
} from "@/lib/company-admin/catalog";
import {
  createCompanyUnit,
  setCompanyUnitStatus,
  updateCompanyUnit,
  type CatalogUnitItem,
  type UnitActionResult,
  type UnitMutationPayload,
} from "@/lib/company-admin/units";

export async function createUnitAction(
  payload: UnitMutationPayload
): Promise<UnitActionResult<CatalogUnitItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await createCompanyUnit({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      payload,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[createUnitAction] Error:", err);
    return { ok: false, error: "Unable to create unit right now." };
  }
}

export async function updateUnitAction(
  unitId: string,
  payload: UnitMutationPayload
): Promise<UnitActionResult<CatalogUnitItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await updateCompanyUnit({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      unitId,
      payload,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[updateUnitAction] Error:", err);
    return { ok: false, error: "Unable to update unit right now." };
  }
}

export async function toggleUnitStatusAction(
  unitId: string,
  isActive: boolean
): Promise<UnitActionResult<CatalogUnitItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await setCompanyUnitStatus({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      unitId,
      isActive,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[toggleUnitStatusAction] Error:", err);
    return { ok: false, error: "Unable to update unit status right now." };
  }
}

export async function createCategoryAction(
  payload: CategoryMutationPayload
): Promise<CatalogActionResult<CatalogCategoryItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await createCompanyCategory({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      payload,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[createCategoryAction] Error:", err);
    return { ok: false, error: "Unable to create category right now." };
  }
}

export async function updateCategoryAction(
  categoryId: string,
  payload: CategoryMutationPayload
): Promise<CatalogActionResult<CatalogCategoryItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await updateCompanyCategory({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      categoryId,
      payload,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[updateCategoryAction] Error:", err);
    return { ok: false, error: "Unable to update category right now." };
  }
}

export async function createProductAction(
  payload: ProductMutationPayload
): Promise<CatalogActionResult<CatalogProductItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await createCompanyProduct({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      payload,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[createProductAction] Error:", err);
    return { ok: false, error: "Unable to create product right now." };
  }
}

export async function updateProductAction(
  productId: string,
  payload: ProductMutationPayload
): Promise<CatalogActionResult<CatalogProductItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await updateCompanyProduct({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      productId,
      payload,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[updateProductAction] Error:", err);
    return { ok: false, error: "Unable to update product right now." };
  }
}

export async function toggleProductStatusAction(
  productId: string,
  nextStatus: ProductStatus
): Promise<CatalogActionResult<CatalogProductItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await setCompanyProductStatus({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      productId,
      nextStatus,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[toggleProductStatusAction] Error:", err);
    return { ok: false, error: "Unable to update product status right now." };
  }
}

export async function createVariantAction(
  payload: VariantMutationPayload
): Promise<CatalogActionResult<CatalogVariantItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await createCompanyVariant({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      payload,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[createVariantAction] Error:", err);
    return { ok: false, error: "Unable to create variant right now." };
  }
}

export async function updateVariantAction(
  variantId: string,
  payload: VariantMutationPayload
): Promise<CatalogActionResult<CatalogVariantItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await updateCompanyVariant({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      variantId,
      payload,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[updateVariantAction] Error:", err);
    return { ok: false, error: "Unable to update variant right now." };
  }
}

export async function toggleVariantStatusAction(
  variantId: string,
  nextStatus: VariantStatus
): Promise<CatalogActionResult<CatalogVariantItem>> {
  const auth = await requireCompanyAdminContext();
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    const res = await setCompanyVariantStatus({
      actorUserId: auth.user.id,
      organizationId: auth.organizationId,
      variantId,
      nextStatus,
    });
    if (res.ok) revalidatePath("/company-admin/catalog");
    return res;
  } catch (err) {
    console.error("[toggleVariantStatusAction] Error:", err);
    return { ok: false, error: "Unable to update variant status right now." };
  }
}
