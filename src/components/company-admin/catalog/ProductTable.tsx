"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CatalogProductItem } from "@/lib/company-admin/catalog";

interface ProductTableProps {
  products: CatalogProductItem[];
  togglingId?: string | null;
  onProductClick: (product: CatalogProductItem) => void;
  onEditProduct?: (product: CatalogProductItem) => void;
  onToggleProductStatus?: (product: CatalogProductItem) => void;
}

export function ProductTable({
  products,
  togglingId = null,
  onProductClick,
  onEditProduct,
  onToggleProductStatus,
}: ProductTableProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-medium text-slate-500">
              <th className="py-3 px-4 font-semibold text-slate-600">Product Name</th>
              <th className="py-3 px-4 font-semibold text-slate-600">Brand</th>
              <th className="py-3 px-4 font-semibold text-slate-600">Category</th>
              <th className="py-3 px-4 font-semibold text-slate-600">Variants</th>
              <th className="py-3 px-4 font-semibold text-slate-600">Status</th>
              <th className="py-3 px-4 text-right font-semibold text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {products.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-16 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <p className="text-sm font-medium text-slate-600">
                      No products found
                    </p>
                    <p className="text-xs text-slate-400">
                      Try adjusting your category filter or add a new product.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const isActive = product.status === "ACTIVE";
                const isToggling = togglingId === product.id;

                return (
                  <tr
                    key={product.id}
                    onClick={() => onProductClick(product)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">
                        {product.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {product.id.slice(0, 8)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {product.brand}
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {product.categoryName}
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {product.variants.length}{" "}
                      {product.variants.length === 1 ? "Variant" : "Variants"}
                    </td>

                    <td className="py-3.5 px-4">
                      {isActive ? (
                        <Badge
                          variant="outline"
                          className="bg-emerald-50 text-emerald-700 border-emerald-200"
                        >
                          Active
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-slate-50 text-slate-500 border-slate-200"
                        >
                          {product.status === "DRAFT"
                            ? "Draft"
                            : product.status === "DISCONTINUED"
                            ? "Discontinued"
                            : "Archived"}
                        </Badge>
                      )}
                    </td>

                    <td
                      className="py-3.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onProductClick(product)}
                        >
                          View Variants
                        </Button>
                        {onEditProduct && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isToggling}
                            onClick={() => onEditProduct(product)}
                          >
                            Edit
                          </Button>
                        )}
                        {onToggleProductStatus && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isToggling}
                            onClick={() => onToggleProductStatus(product)}
                            className={
                              isActive
                                ? "text-amber-700 hover:text-amber-800 hover:bg-amber-50"
                                : "text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50"
                            }
                          >
                            {isToggling
                              ? "..."
                              : isActive
                              ? "Deactivate"
                              : "Activate"}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
