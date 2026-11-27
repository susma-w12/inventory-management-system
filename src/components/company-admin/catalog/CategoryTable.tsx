"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { Category } from "@/types";
import { formatNepalDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface CategoryTableProps {
  categories: Category[];
  onEditCategory?: (category: Category) => void;
}

export function CategoryTable({
  categories,
  onEditCategory,
}: CategoryTableProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = categories.filter(
    (c) =>
      c.Name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.Code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.Description || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-3">
      {/* Search Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative min-w-[280px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search categories by name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 font-medium"
          />
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing <span className="font-semibold text-slate-900">{filtered.length}</span>{" "}
          {filtered.length === 1 ? "category" : "categories"}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-4 font-semibold text-slate-600">Category Name</th>
                <th className="py-3 px-4 font-semibold text-slate-600">Category Code</th>
                <th className="py-3 px-4 font-semibold text-slate-600">Description</th>
                <th className="py-3 px-4 font-semibold text-slate-600">Products Linked</th>
                <th className="py-3 px-4 font-semibold text-slate-600">Status</th>
                <th className="py-3 px-4 font-semibold text-slate-600">Created Date</th>
                <th className="py-3 px-4 text-right font-semibold text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center justify-center space-y-1">
                      <p className="text-sm font-medium text-slate-600">No categories found</p>
                      <p className="text-xs text-slate-400">Try adjusting your search terms.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((cat) => {
                  const isActive = cat.Status === "active";

                  return (
                    <tr
                      key={cat.Category_ID}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {/* Category Name (Clean text, no icon box) */}
                      <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {cat.Name}
                      </td>

                      {/* Category Code (Clean text, no pill) */}
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-700 whitespace-nowrap">
                        {cat.Code}
                      </td>

                      {/* Description */}
                      <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                        {cat.Description || "—"}
                      </td>

                      {/* Products Linked (Clean text only, no pill, no icon) */}
                      <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                        {cat.Product_Count || 0}{" "}
                        {cat.Product_Count === 1 ? "Product" : "Products"}
                      </td>

                      {/* Status (Shadcn Badge) */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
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

                      {/* Created Date */}
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {formatNepalDate(cat.Created_At)}
                      </td>

                      {/* Actions: Edit button with standard size="sm" */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onEditCategory && onEditCategory(cat)}
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
