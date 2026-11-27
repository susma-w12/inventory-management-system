"use client";

import React from "react";
import { Product, ProductVariant } from "@/types";
import { MOCK_VARIANTS } from "@/lib/mockData";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ProductTableProps {
  products: Product[];
  variants?: ProductVariant[];
  onProductClick: (product: Product) => void;
  onEditProduct?: (product: Product) => void;
}

export function ProductTable({
  products,
  variants,
  onProductClick,
  onEditProduct,
}: ProductTableProps) {
  const getProductVariants = (productId: string) => {
    const list = variants || MOCK_VARIANTS;
    return list.filter((v) => v.Product_ID === productId);
  };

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
                    <p className="text-sm font-medium text-slate-600">No products found</p>
                    <p className="text-xs text-slate-400">Try adjusting your category filter or search query.</p>
                  </div>
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const variants = getProductVariants(product.Product_ID);
                const isActive = product.Status === "active";

                return (
                  <tr
                    key={product.Product_ID}
                    onClick={() => onProductClick(product)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    {/* Product Name (Clean text, no icon box) */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">
                        {product.Name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {product.Product_ID}
                      </div>
                    </td>

                    {/* Brand */}
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {product.Brand}
                    </td>

                    {/* Category (Clean text, no pill, no icon) */}
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {product.Category}
                    </td>

                    {/* SKU Variants (Clean text, no pill, no icon) */}
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {variants.length} {variants.length === 1 ? "Variant" : "Variants"}
                    </td>

                    {/* Status (Shadcn Badge) */}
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
                          Inactive
                        </Badge>
                      )}
                    </td>

                    {/* Actions: View Variants as size="sm" outline button & Edit as size="sm" ghost button */}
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
                            onClick={() => onEditProduct(product)}
                          >
                            Edit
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
