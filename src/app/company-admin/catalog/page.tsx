"use client";

import React, { useState } from "react";
import {
  Layers,
  Search,
  FileSpreadsheet,
  Plus,
} from "lucide-react";
import {
  MOCK_PRODUCTS,
  MOCK_CATEGORIES,
  MOCK_VARIANTS,
  MOCK_VARIANT_UNITS,
} from "@/lib/mockData";
import { Product, Category, ProductVariant, VariantUnit } from "@/types";
import { ProductTable } from "@/components/company-admin/catalog/ProductTable";
import { VariantSheet } from "@/components/company-admin/catalog/VariantSheet";
import { CategoryTable } from "@/components/company-admin/catalog/CategoryTable";
import { AddCategoryModal } from "@/components/company-admin/catalog/AddCategoryModal";
import { AddProductModal } from "@/components/company-admin/catalog/AddProductModal";
import { AddVariantModal } from "@/components/company-admin/catalog/AddVariantModal";
import { ImportWizardModal } from "@/components/company-admin/shared/ImportWizardModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";

export default function CatalogPage() {
  const [activeTab, setActiveTab] = useState<"products" | "categories">("products");
  const [products, setProducts] = useState<Product[]>(() => MOCK_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(() => MOCK_CATEGORIES);
  const [variants, setVariants] = useState<ProductVariant[]>(() => MOCK_VARIANTS);
  const [variantUnits, setVariantUnits] = useState<VariantUnit[]>(
    () => MOCK_VARIANT_UNITS
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Modals state
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [isAddVariantOpen, setIsAddVariantOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null);
  const [variantParentProduct, setVariantParentProduct] = useState<Product | null>(null);

  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (toast: Omit<ToastMessage, "id">) => {
    const id = Date.now().toString();
    setToasts((prev) => [...prev, { ...toast, id }]);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const filteredProducts = products.filter((prod) => {
    const matchesSearch =
      prod.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.Brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.Category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory =
      selectedCategory === "all" || prod.Category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleOpenDrawer = (product: Product) => {
    setSelectedProduct(product);
    setIsDrawerOpen(true);
  };

  // Product Add / Edit
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setIsAddProductOpen(true);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setIsAddProductOpen(true);
  };

  const handleSaveProduct = (prodData: Product) => {
    if (editingProduct) {
      setProducts((prev) =>
        prev.map((p) => (p.Product_ID === prodData.Product_ID ? prodData : p))
      );
      if (selectedProduct?.Product_ID === prodData.Product_ID) {
        setSelectedProduct(prodData);
      }
      addToast({
        type: "success",
        title: "Product Updated",
        description: `Product "${prodData.Name}" details have been updated.`,
      });
      setEditingProduct(null);
    } else {
      setProducts((prev) => [prodData, ...prev]);
      addToast({
        type: "success",
        title: "Product Created",
        description: `Product "${prodData.Name}" (${prodData.Brand}) added to catalog.`,
      });
    }
    setIsAddProductOpen(false);
  };

  // Variant Add / Edit
  const handleOpenAddVariant = (prod: Product) => {
    setVariantParentProduct(prod);
    setEditingVariant(null);
    setIsAddVariantOpen(true);
  };

  const handleOpenEditVariant = (variant: ProductVariant) => {
    const parent =
      products.find((p) => p.Product_ID === variant.Product_ID) || selectedProduct;
    setVariantParentProduct(parent || null);
    setEditingVariant(variant);
    setIsAddVariantOpen(true);
  };

  const handleSaveVariant = (
    variantData: ProductVariant,
    unitData: VariantUnit
  ) => {
    if (editingVariant) {
      setVariants((prev) =>
        prev.map((v) =>
          v.Variant_ID === variantData.Variant_ID ? variantData : v
        )
      );
      setVariantUnits((prev) => {
        const exists = prev.some((u) => u.Variant_ID === variantData.Variant_ID);
        if (exists) {
          return prev.map((u) =>
            u.Variant_ID === variantData.Variant_ID ? unitData : u
          );
        }
        return [...prev, unitData];
      });

      addToast({
        type: "success",
        title: "Variant Updated",
        description: `SKU "${variantData.Variant_Name}" (${variantData.SKU_Code}) updated successfully.`,
      });
      setEditingVariant(null);
    } else {
      setVariants((prev) => [...prev, variantData]);
      setVariantUnits((prev) => [...prev, unitData]);

      addToast({
        type: "success",
        title: "Variant Created",
        description: `New SKU "${variantData.Variant_Name}" (${variantData.SKU_Code}) added to ${variantParentProduct?.Name || "product"}.`,
      });
    }
    setIsAddVariantOpen(false);
  };

  // Category Add / Edit
  const handleSaveCategory = (cat: Category) => {
    if (editingCategory) {
      setCategories((prev) =>
        prev.map((c) => (c.Category_ID === cat.Category_ID ? cat : c))
      );
      addToast({
        type: "success",
        title: "Category Updated",
        description: `Category "${cat.Name}" was updated successfully.`,
      });
      setEditingCategory(null);
    } else {
      setCategories((prev) => [cat, ...prev]);
      addToast({
        type: "success",
        title: "Category Created",
        description: `Category "${cat.Name}" (${cat.Code}) created successfully.`,
      });
    }
  };

  const handleEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setIsAddCategoryOpen(true);
  };

  const handleImportSuccess = (count: number, filename: string) => {
    addToast({
      type: "success",
      title: "Excel Catalog Import Completed",
      description: `Successfully processed and committed ${count} product and variant rows from "${filename}".`,
    });
  };

  return (
    <div className="space-y-4">
      {/* 1. TOP HEADER (Matching Inventory, Transfers, Orders) */}
      <div className="flex items-center justify-between pb-1">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-slate-700" />
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Product Catalog
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain master product hierarchy, sellable FMCG variant SKUs, and category taxonomies
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            Import CSV / Excel
          </button>

          {activeTab === "categories" ? (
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

      {/* 2. TABS ROW (Matching Inventory, Transfers, Orders) */}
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
      </div>

      {/* TAB CONTENT: PRODUCTS */}
      {activeTab === "products" && (
        <div className="space-y-3">
          {/* Filter and Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative min-w-[280px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by name or brand..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
              />
            </div>

            {/* Category Filter Dropdown */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.Category_ID} value={c.Name}>
                  {c.Name}
                </option>
              ))}
            </select>
          </div>

          {/* Product Table with Reactive Variants & Edit Handlers */}
          <ProductTable
            products={filteredProducts}
            variants={variants}
            onProductClick={handleOpenDrawer}
            onEditProduct={handleOpenEditProduct}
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

      {/* Modular Variant Drawer */}
      <VariantSheet
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        product={selectedProduct}
        variants={variants}
        variantUnits={variantUnits}
        onAddVariant={handleOpenAddVariant}
        onEditVariant={handleOpenEditVariant}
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
        initialUnit={
          editingVariant
            ? variantUnits.find((u) => u.Variant_ID === editingVariant.Variant_ID) || null
            : null
        }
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

      {/* 3-Step Import Wizard Modal */}
      <ImportWizardModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        type="catalog"
        onSuccess={handleImportSuccess}
      />

      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
