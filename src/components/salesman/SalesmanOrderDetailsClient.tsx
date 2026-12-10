"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Store,
  Calendar,
  FileText,
  CheckCircle2,
  Clock,
  XCircle,
  Lock,
} from "lucide-react";
import { SalesmanStatusBadge } from "@/components/salesman/SalesmanStatusBadge";
import { cn } from "@/lib/utils";
import type { SalesmanOrderDto } from "@/lib/salesman/orders";

export function SalesmanOrderDetailsClient({
  order,
}: {
  order: SalesmanOrderDto | null;
}) {
  if (!order) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-3">
        <p className="text-sm font-bold text-[#162B4C]">Order not found</p>
        <p className="text-xs text-slate-500">
          This order reference may not exist or does not belong to your account.
        </p>
        <Link
          href="/salesman/orders"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#162B4C] text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to My Orders
        </Link>
      </div>
    );
  }

  const totalOrderedCases = order.items.reduce(
    (sum, line) => sum + line.orderedQty,
    0
  );
  const hasInvoicedQuantities = order.items.some(
    (line) => line.invoicedQty !== null
  );
  const totalInvoicedCases = order.items.reduce(
    (sum, line) => sum + (line.invoicedQty ?? 0),
    0
  );

  const steps = [
    {
      label: "Submitted",
      done: true,
      sub: `${order.submittedDateLabel}, ${order.submittedTimeLabel}`,
    },
    {
      label:
        order.status === "Partly Invoiced"
          ? "Partly Invoiced"
          : "Distributor Review",
      done: order.status !== "New" && order.status !== "Cancelled",
      sub:
        order.status === "New"
          ? "Awaiting distributor billing"
          : order.invoicedDateLabel ?? "Reviewed",
    },
    {
      label: "Invoiced",
      done: order.status === "Invoiced",
      sub:
        order.status === "Invoiced"
          ? "Confirmed by distributor"
          : "Pending full invoice",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/salesman/orders"
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            aria-label="Back to My Orders"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-base font-bold text-[#162B4C] tabular-nums">
              {order.orderRef}
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-slate-400" />
              {order.submittedDateLabel}, {order.submittedTimeLabel}
            </p>
          </div>
        </div>
        <SalesmanStatusBadge status={order.status} />
      </div>

      {/* Two-Column Desktop Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="space-y-4 lg:col-span-1">
          {/* Retailer Info */}
          <section className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
              <Store className="w-4 h-4 text-[#162B4C]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Retailer
              </p>
              <p className="text-sm font-bold text-[#162B4C]">
                {order.retailerName}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {order.retailerCode} &bull; {order.area}
              </p>
            </div>
          </section>

          {/* Status Progression */}
          <section className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Order Status Progression
            </h2>

            {order.status === "Cancelled" ? (
              <div className="flex items-start gap-2.5 bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800">
                <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Order Cancelled</p>
                  <p className="text-rose-700 mt-0.5">
                    This order was cancelled before invoicing.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {steps.map((s, idx) => (
                  <div key={s.label} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full flex items-center justify-center border",
                          s.done
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "bg-slate-100 border-slate-300 text-slate-400"
                        )}
                      >
                        {s.done ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                      </div>
                      {idx < steps.length - 1 && (
                        <div
                          className={cn(
                            "w-0.5 h-5 mt-1",
                            s.done ? "bg-emerald-300" : "bg-slate-200"
                          )}
                        />
                      )}
                    </div>
                    <div className="min-w-0 -mt-0.5">
                      <p
                        className={cn(
                          "text-xs font-bold",
                          s.done ? "text-[#162B4C]" : "text-slate-400"
                        )}
                      >
                        {s.label}
                      </p>
                      <p className="text-[11px] text-slate-500">{s.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Order Note */}
          {order.note && (
            <section className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs space-y-1">
              <p className="text-xs font-bold text-[#162B4C] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>Order Note</span>
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {order.note}
              </p>
            </section>
          )}
        </div>

        {/* Ordered & Invoiced Quantities (Read-Only, No Prices) */}
        <section className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xs font-bold text-[#162B4C]">
              Product Lines ({order.items.length})
            </h2>
            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Read-only
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {order.items.map((line) => (
              <div key={line.id} className="p-3.5 space-y-2">
                <div>
                  <p className="text-xs font-bold text-[#162B4C]">
                    {line.productName}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {line.sku} &bull; {line.packSize}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <div className="flex-1 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                    <span className="text-slate-500 text-[11px]">Ordered</span>
                    <span className="font-bold text-[#162B4C] tabular-nums">
                      {line.orderedQty} {line.unit}
                    </span>
                  </div>
                  <div className="flex-1 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5 flex items-center justify-between">
                    <span className="text-slate-500 text-[11px]">Invoiced</span>
                    <span
                      className={cn(
                        "font-bold tabular-nums",
                        line.invoicedQty === null
                          ? "text-slate-400"
                          : line.invoicedQty === line.orderedQty
                          ? "text-emerald-700"
                          : "text-amber-700"
                      )}
                    >
                      {line.invoicedQty === null
                        ? "Pending"
                        : `${line.invoicedQty} ${line.unit}`}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="px-3.5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">Total Cases</span>
            <div className="flex items-center gap-3 tabular-nums">
              <span className="font-bold text-[#162B4C]">
                Ordered: {totalOrderedCases}
              </span>
              {hasInvoicedQuantities && (
                <span className="font-bold text-emerald-700">
                  Invoiced: {totalInvoicedCases}
                </span>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
