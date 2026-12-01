"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import {
  INITIAL_ORDERS,
  INITIAL_RETAILERS,
  SALESMAN_CATALOG,
  SALESMAN_PROFILE,
  SalesmanOrder,
  SalesmanOrderLine,
  SalesmanProduct,
  SalesmanProfile,
  SalesmanRetailer,
} from "@/lib/salesmanMockData";

interface NewRetailerInput {
  shopName: string;
  proprietorName: string;
  phone: string;
  area: string;
  address: string;
  channelType?: SalesmanRetailer["channelType"];
}

interface SubmitOrderInput {
  retailerId: string;
  items: { productId: string; quantity: number }[];
  note?: string;
}

interface SalesmanContextValue {
  profile: SalesmanProfile;
  retailers: SalesmanRetailer[];
  orders: SalesmanOrder[];
  catalog: SalesmanProduct[];
  addRetailer: (input: NewRetailerInput) => SalesmanRetailer;
  submitOrder: (input: SubmitOrderInput) => SalesmanOrder;
  getOrderById: (id: string) => SalesmanOrder | undefined;
  getRetailerById: (id: string) => SalesmanRetailer | undefined;
}

const SalesmanContext = createContext<SalesmanContextValue | null>(null);

export function SalesmanProvider({ children }: { children: React.ReactNode }) {
  const [retailers, setRetailers] = useState<SalesmanRetailer[]>(INITIAL_RETAILERS);
  const [orders, setOrders] = useState<SalesmanOrder[]>(INITIAL_ORDERS);

  const addRetailer = useCallback((input: NewRetailerInput): SalesmanRetailer => {
    const areaPrefix =
      input.area
        .trim()
        .toUpperCase()
        .replace(/[^A-Z]/g, "")
        .slice(0, 2) || "KT";
    const num = String(retailers.length + 11).padStart(2, "0");

    const created: SalesmanRetailer = {
      id: `ret-${Date.now()}`,
      code: `RET-${areaPrefix}-${num}`,
      shopName: input.shopName.trim(),
      proprietorName: input.proprietorName.trim(),
      phone: input.phone.trim(),
      area: input.area.trim(),
      address: input.address.trim(),
      channelType: input.channelType ?? "Kirana Store",
      lastVisitedLabel: "Just added",
    };

    setRetailers((prev) => [created, ...prev]);
    return created;
  }, [retailers.length]);

  const submitOrder = useCallback(
    (input: SubmitOrderInput): SalesmanOrder => {
      const retailer = retailers.find((r) => r.id === input.retailerId);
      const nextNum = 1043 + (orders.length - INITIAL_ORDERS.length);
      const now = new Date();
      const timeLabel = now.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

      const orderLines: SalesmanOrderLine[] = input.items
        .map((line): SalesmanOrderLine | null => {
          const product = SALESMAN_CATALOG.find((p) => p.id === line.productId);
          if (!product || line.quantity <= 0) return null;
          return {
            productId: product.id,
            sku: product.sku,
            productName: `${product.name} (${product.variant})`,
            packSize: product.packSize,
            unit: product.unit,
            orderedQty: line.quantity,
            invoicedQty: null,
          };
        })
        .filter((item): item is SalesmanOrderLine => item !== null);

      const newOrder: SalesmanOrder = {
        id: `ord-${nextNum}`,
        orderRef: `SO-2026-${nextNum}`,
        retailerId: input.retailerId,
        retailerName: retailer?.shopName ?? "Assigned Retailer",
        retailerCode: retailer?.code ?? "RET-KTM",
        area: retailer?.area ?? "Kathmandu",
        submittedDateLabel: "Today",
        submittedTimeLabel: timeLabel,
        isToday: true,
        status: "New",
        note: input.note?.trim() || undefined,
        items: orderLines,
      };

      setOrders((prev) => [newOrder, ...prev]);
      setRetailers((prev) =>
        prev.map((r) =>
          r.id === input.retailerId
            ? { ...r, lastVisitedLabel: `Today, ${timeLabel}` }
            : r
        )
      );
      return newOrder;
    },
    [orders.length, retailers]
  );

  const getOrderById = useCallback(
    (id: string) => orders.find((o) => o.id === id),
    [orders]
  );

  const getRetailerById = useCallback(
    (id: string) => retailers.find((r) => r.id === id),
    [retailers]
  );

  return (
    <SalesmanContext.Provider
      value={{
        profile: SALESMAN_PROFILE,
        retailers,
        orders,
        catalog: SALESMAN_CATALOG,
        addRetailer,
        submitOrder,
        getOrderById,
        getRetailerById,
      }}
    >
      {children}
    </SalesmanContext.Provider>
  );
}

export function useSalesman() {
  const ctx = useContext(SalesmanContext);
  if (!ctx) {
    throw new Error("useSalesman must be used inside SalesmanProvider");
  }
  return ctx;
}
