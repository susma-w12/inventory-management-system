"use client";

import React, { useEffect, useState } from "react";
import { Layers, Search, Plus } from "lucide-react";
import { ProductTable } from "@/components/company-admin/catalog/ProductTable";
import { VariantSheet } from "@/components/company-admin/catalog/VariantSheet";
import { CategoryTable } from "@/components/company-admin/catalog/CategoryTable";
import { UnitsTable } from "@/components/company-admin/catalog/UnitsTable";
import { AddUnitModal } from "@/components/company-admin/catalog/AddUnitModal";
import { AddCategoryModal } from "@/components/company-admin/catalog/AddCategoryModal";
import { AddProductModal } from "@/components/company-admin/catalog/AddProductModal";
import { AddVariantModal } from "@/components/company-admin/catalog/AddVariantModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import {
  createCategoryAction,
  createProductAction,
  createUnitAction,
  createVariantAction,
  toggleProductStatusAction,
  toggleUnitStatusAction,
  toggleVariantStatusAction,
  updateCategoryAction,
  updateProductAction,
  updateUnitAction,
  updateVariantAction,
} from "@/app/company-admin/catalog/actions";
import type {
  CatalogActionResult,
  CatalogCategoryItem,
  CatalogProductItem,
  CatalogVariantItem,
  CategoryMutationPayload,
  ProductMutationPayload,
  VariantMutationPayload,
} from "@/lib/company-admin/catalog";
import type {
  CatalogUnitItem,
  UnitActionResult,
  UnitMutationPayload,
} from "@/lib/company-admin/unit-types";

interface CatalogClientProps {
  initialCategories: CatalogCategoryItem[];
  initialProducts: CatalogProductItem[];
  initialUnits: CatalogUnitItem[];
}

export function CatalogClient({
  initialCategories,
  initialProducts,
  initialUnits,
}: CatalogClientProps) {
  const [activeTab, setActiveTab] = useState<
    "products" | "categories" | "units"
  >("products");
  const [products, setProducts] =
    useState<CatalogProductItem[]>(initialProducts);
  const [categories, setCategories] =
    useState<CatalogCategoryItem[]>(initialCategories);
  const [units, setUnits] = useState<CatalogUnitItem[]>(initialUnits);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );

  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<CatalogProductItem | null>(null);

  const [isAddVariantOpen, setIsAddVariantOpen] = useState(false);
  const [editingVariant, setEditingVariant] =
    useState<CatalogVariantItem | null>(null);
  const [variantParentProduct, setVariantParentProduct] =
    useState<CatalogProductItem | null>(null);

  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<CatalogCategoryItem | null>(null);

  const [isAddUnitOpen, setIsAddUnitOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<CatalogUnitItem | null>(null);
  const [togglingUnitId, setTogglingUnitId] = useState<string | null>(null);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [togglingProductId, setTogglingProductId] = useState<string | null>(
    null
  );
  const [togglingVariantId, setTogglingVariantId] = useState<string | null>(
    null
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  useEffect(() => {
    setUnits(initialUnits);
  }, [initialUnits]);

  const selectedProduct =
    products.find((p) => p.id === selectedProductId) || null;

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const filteredProducts = products.filter((prod) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      prod.name.toLowerCase().includes(q) ||
      prod.brand.toLowerCase().includes(q) ||
      prod.categoryName.toLowerCase().includes(q) ||
      prod.variants.some(
        (v) =>
          v.skuCode.toLowerCase().includes(q) ||
          v.variantName.toLowerCase().includes(q)
      );

    const matchesCategory =
      selectedCategoryId === "all" || prod.categoryId === selectedCategoryId;

    return matchesSearch && matchesCategory;
  });

  const handleOpenDrawer = (product: CatalogProductItem) => {
    setSelectedProductId(product.id);
    setIsDrawerOpen(true);
  };

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setIsAddProductOpen(true);
  };

  const handleOpenEditProduct = (prod: CatalogProductItem) => {
    setEditingProduct(prod);
    setIsAddProductOpen(true);
  };

  const handleSaveProduct = async (
    payload: ProductMutationPayload,
    editingId?: string
  ): Promise<CatalogActionResult<CatalogProductItem>> => {
    if (editingId) {
      const res = await updateProductAction(editingId, payload);
      if (res.ok && res.data) {
        const updated = res.data;
        setProducts((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p))
        );
        addToast({
          type: "success",
          title: "Product Updated",
          description: `Product "${updated.name}" details have been updated.`,
        });
        setEditingProduct(null);
      }
      return res;
    }

    const res = await createProductAction(payload);
    if (res.ok && res.data) {
      const created = res.data;
      setProducts((prev) => [created, ...prev]);
      addToast({
        type: "success",
        title: "Product Created",
        description: `Product "${created.name}" (${created.brand}) added to catalog.`,
      });
    }
    return res;
  };

  const handleToggleProductStatus = async (product: CatalogProductItem) => {
    const nextStatus =
      product.status === "ACTIVE" ? "DISCONTINUED" : "ACTIVE";
    setTogglingProductId(product.id);

    try {
      const res = await toggleProductStatusAction(product.id, nextStatus);
      if (!res.ok || !res.data) {
        addToast({
          type: "error",
          title: "Status Update Failed",
          description: res.error || "Unable to update product status.",
        });
        return;
      }

      const updated = res.data;
      setProducts((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      addToast({
        type: "success",
        title:
          nextStatus === "ACTIVE"
            ? "Product Activated"
            : "Product Deactivated",
        description: `"${updated.name}" is now ${
          nextStatus === "ACTIVE" ? "Active" : "Discontinued"
        }.`,
      });
    } finally {
      setTogglingProductId(null);
    }
  };

  const handleOpenAddVariant = (prod: CatalogProductItem) => {
    setVariantParentProduct(prod);
    setEditingVariant(null);
    setIsAddVariantOpen(true);
  };

  const handleOpenEditVariant = (variant: CatalogVariantItem) => {
    const parent =
      products.find((p) => p.id === variant.productId) || selectedProduct;
    setVariantParentProduct(parent || null);
    setEditingVariant(variant);
    setIsAddVariantOpen(true);
  };

  const handleSaveVariant = async (
    payload: VariantMutationPayload,
    editingVariantId?: string
  ): Promise<CatalogActionResult<CatalogVariantItem>> => {
    if (editingVariantId) {
      const res = await updateVariantAction(editingVariantId, payload);
      if (res.ok && res.data) {
        const updated = res.data;
        setProducts((prev) =>
          prev.map((p) =>
            p.id === updated.productId
              ? {
                  ...p,
                  variants: p.variants.map((v) =>
                    v.id === updated.id ? updated : v
                  ),
                }
              : p
          )
        );
        addToast({
          type: "success",
          title: "Variant Updated",
          description: `SKU "${updated.variantName}" (${updated.skuCode}) updated successfully.`,
        });
        setEditingVariant(null);
      }
      return res;
    }

    const res = await createVariantAction(payload);
    if (res.ok && res.data) {
      const created = res.data;
      setProducts((prev) =>
        prev.map((p) =>
          p.id === created.productId
            ? { ...p, variants: [...p.variants, created] }
            : p
        )
      );
      addToast({
        type: "success",
        title: "Variant Created",
        description: `New SKU "${created.variantName}" (${created.skuCode}) added to ${
          variantParentProduct?.name || "product"
        }.`,
      });
    }
    return res;
  };

  const handleToggleVariantStatus = async (variant: CatalogVariantItem) => {
    const nextStatus =
      variant.status === "ACTIVE" ? "DISCONTINUED" : "ACTIVE";
    setTogglingVariantId(variant.id);

    try {
      const res = await toggleVariantStatusAction(variant.id, nextStatus);
      if (!res.ok || !res.data) {
        addToast({
          type: "error",
          title: "Status Update Failed",
          description: res.error || "Unable to update variant status.",
        });
        return;
      }

      const updated = res.data;
      setProducts((prev) =>
        prev.map((p) =>
          p.id === updated.productId
            ? {
                ...p,
                variants: p.variants.map((v) =>
                  v.id === updated.id ? updated : v
                ),
              }
            : p
        )
      );
      addToast({
        type: "success",
        title:
          nextStatus === "ACTIVE"
            ? "Variant Activated"
            : "Variant Deactivated",
        description: `SKU "${updated.skuCode}" is now ${
          nextStatus === "ACTIVE" ? "Active" : "Discontinued"
        }.`,
      });
    } finally {
      setTogglingVariantId(null);
    }
  };

  const handleSaveCategory = async (
    payload: CategoryMutationPayload,
    editingId?: string
  ): Promise<CatalogActionResult<CatalogCategoryItem>> => {
    if (editingId) {
      const res = await updateCategoryAction(editingId, payload);
      if (res.ok && res.data) {
        const updated = res.data;
        setCategories((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c))
        );
        addToast({
          type: "success",
          title: "Category Updated",
          description: `Category "${updated.name}" was updated successfully.`,
        });
        setEditingCategory(null);
      }
      return res;
    }

    const res = await createCategoryAction(payload);
    if (res.ok && res.data) {
      const created = res.data;
      setCategories((prev) => [created, ...prev]);
      addToast({
        type: "success",
        title: "Category Created",
        description: `Category "${created.name}" (${created.code}) created successfully.`,
      });
    }
    return res;
  };

  const handleEditCategory = (cat: CatalogCategoryItem) => {
    setEditingCategory(cat);
    setIsAddCategoryOpen(true);
  };

  const handleSaveUnit = async (
    payload: UnitMutationPayload,
    editingId?: string
  ): Promise<UnitActionResult<CatalogUnitItem>> => {
    if (editingId) {
      const res = await updateUnitAction(editingId, payload);
      if (res.ok && res.data) {
        const updated = res.data;
        setUnits((prev) =>
          prev.map((u) => (u.id === updated.id ? updated : u))
        );
        addToast({
          type: "success",
          title: "Unit Updated",
          description: `Unit "${updated.name}" (${updated.symbol}) was updated.`,
        });
        setEditingUnit(null);
      }
      return res;
    }

    const res = await createUnitAction(payload);
    if (res.ok && res.data) {
      const created = res.data;
      setUnits((prev) => [...prev, created]);
      addToast({
        type: "success",
        title: "Unit Created",
        description: `Unit "${created.name}" (${created.symbol}) is ready to use.`,
      });
    }
    return res;
  };

  const handleEditUnit = (unit: CatalogUnitItem) => {
    setEditingUnit(unit);
    setIsAddUnitOpen(true);
  };

  const handleToggleUnitStatus = async (unit: CatalogUnitItem) => {
    const nextState = !unit.isActive;
    setTogglingUnitId(unit.id);

    try {
      const res = await toggleUnitStatusAction(unit.id, nextState);
      if (!res.ok || !res.data) {
        addToast({
          type: "error",
          title: "Status Update Failed",
          description: res.error || "Unable to update unit status.",
        });
        return;
      }

      const updated = res.data;
      setUnits((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
      addToast({
        type: "success",
        title: nextState ? "Unit Activated" : "Unit Deactivated",
        description: `"${updated.name}" is now ${
          nextState ? "Active" : "Inactive"
        }.`,
      });
    } finally {
      setTogglingUnitId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Product Catalog
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain master product hierarchy, sellable FMCG variant SKUs, and
            category taxonomies
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {activeTab === "units" ? (
            <button
              onClick={() => {
                setEditingUnit(null);
                setIsAddUnitOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Unit
            </button>
          ) : activeTab === "categories" ? (
            <button
              onClick={() => {
                setEditingCategory(null);
                setIsAddCategoryOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Category
            </button>
          ) : (
            <button
              onClick={handleOpenAddProduct}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white bg-[#162B4C] hover:bg-[#0F1D33] shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
          )}
        </div>
      </div>

      {/* 2. TABS ROW */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          onClick={() => setActiveTab("products")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            activeTab === "products"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Products &amp; Variants
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({products.length})
          </span>
        </button>

        <button
          onClick={() => setActiveTab("categories")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            activeTab === "categories"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Product Categories
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({categories.length})
          </span>
        </button>

        <button
          onClick={() => setActiveTab("units")}
          className={`py-2 text-xs font-medium transition-colors relative whitespace-nowrap ${
            activeTab === "units"
              ? "text-slate-900 border-b-2 border-slate-900 font-semibold"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          Units of Measurement
          <span className="ml-1.5 text-[11px] text-slate-400 font-normal">
            ({units.length})
          </span>
        </button>
      </div>

      {/* TAB CONTENT: PRODUCTS */}
      {activeTab === "products" && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative min-w-[280px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by name, brand, or SKU..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <ProductTable
            products={filteredProducts}
            togglingId={togglingProductId}
            onProductClick={handleOpenDrawer}
            onEditProduct={handleOpenEditProduct}
            onToggleProductStatus={handleToggleProductStatus}
          />
        </div>
      )}

      {/* TAB CONTENT: CATEGORIES */}
      {activeTab === "categories" && (
        <CategoryTable
          categories={categories}
          onEditCategory={handleEditCategory}
        />
      )}

      {/* TAB CONTENT: UNITS OF MEASUREMENT */}
      {activeTab === "units" && (
        <UnitsTable
          units={units}
          togglingId={togglingUnitId}
          onEditUnit={handleEditUnit}
          onToggleUnitStatus={handleToggleUnitStatus}
        />
      )}

      {/* Variant Drawer */}
      <VariantSheet
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        product={selectedProduct}
        togglingVariantId={togglingVariantId}
        onAddVariant={handleOpenAddVariant}
        onEditVariant={handleOpenEditVariant}
        onToggleVariantStatus={handleToggleVariantStatus}
      />

      {/* Add / Edit Product Modal */}
      <AddProductModal
        isOpen={isAddProductOpen}
        onClose={() => {
          setIsAddProductOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSaveProduct}
        categories={categories}
        initialProduct={editingProduct}
      />

      {/* Add / Edit Variant Modal */}
      <AddVariantModal
        isOpen={isAddVariantOpen}
        onClose={() => {
          setIsAddVariantOpen(false);
          setEditingVariant(null);
          setVariantParentProduct(null);
        }}
        product={variantParentProduct || selectedProduct}
        initialVariant={editingVariant}
        units={units}
        onSubmit={handleSaveVariant}
      />

      {/* Add / Edit Category Modal */}
      <AddCategoryModal
        isOpen={isAddCategoryOpen}
        onClose={() => {
          setIsAddCategoryOpen(false);
          setEditingCategory(null);
        }}
        onSubmit={handleSaveCategory}
        initialCategory={editingCategory}
      />

      {/* Add / Edit Unit Modal */}
      <AddUnitModal
        key={`${editingUnit?.id ?? "new"}-${isAddUnitOpen}`}
        isOpen={isAddUnitOpen}
        onClose={() => {
          setIsAddUnitOpen(false);
          setEditingUnit(null);
        }}
        onSubmit={handleSaveUnit}
        initialUnit={editingUnit}
      />

      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
