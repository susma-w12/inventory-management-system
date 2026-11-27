"use client";

import React from "react";
import Link from "next/link";
import {
  Package,
  Truck,
  Inbox,
  Clock,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import {
  MOCK_SALES_COMPARISON_DATA,
  calculateInventoryLedger,
} from "@/lib/mockData";
import { formatNPR } from "@/lib/utils";
import { StatCard } from "@/components/company-admin/dashboard/StatCard";
import { SalesChart } from "@/components/company-admin/dashboard/SalesChart";
import { NodeDistributionChart } from "@/components/company-admin/dashboard/NodeDistributionChart";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function CompanyAdminDashboard() {
  const ledger = calculateInventoryLedger();

  // Calculate live total stock value across all nodes
  const totalStockValue = ledger.reduce((acc, row) => {
    return acc + row.totalQty * 25; // Weighted average FMCG trade price
  }, 0);

  // In-transit calculation
  const totalInTransitValue = ledger.reduce((acc, row) => {
    return acc + row.inTransitQty * 25;
  }, 0);

  // Aging in-transit table data with real routes
  const inTransitTableData = [
    {
      id: "TRF-003",
      route: "Kathmandu Depot → Pokhara Godown",
      date: "Nov 14, 2026",
      days: 5,
      status: "delayed",
    },
    {
      id: "TRF-005",
      route: "Central Warehouse → Butwal Depot",
      date: "Nov 15, 2026",
      days: 4,
      status: "delayed",
    },
    {
      id: "TRF-002",
      route: "Kathmandu Depot → KTM Suppliers",
      date: "Nov 18, 2026",
      days: 1,
      status: "normal",
    },
    {
      id: "TRF-001",
      route: "Central Warehouse → KTM Depot",
      date: "Nov 17, 2026",
      days: 2,
      status: "normal",
    },
  ];

  // Action required table data (Low Stock & Expiry)
  const actionRequiredData = [
    {
      product: "Bru Instant Coffee 50g",
      location: "Kathmandu Depot",
      type: "expiry",
      qty: "10 Cases (400 pcs)",
      badgeText: "Expiry Risk",
    },
    {
      product: "Wai Wai Chicken 75g",
      location: "Kathmandu Depot",
      type: "low_stock",
      qty: "3 Cases (90 pcs)",
      badgeText: "Low Stock",
    },
    {
      product: "Bru Coffee Gold 100g",
      location: "Birgunj Central Godown",
      type: "low_stock",
      qty: "0.5 Cases (12 jars)",
      badgeText: "Low Stock",
    },
    {
      product: "Maggi Masala Noodles 70g",
      location: "Birgunj Central Godown",
      type: "expiry",
      qty: "20 Cases (480 pcs)",
      badgeText: "Expiry Risk",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Page Header - 22px semibold, 12px description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#162B4C] leading-tight">
            Company Dashboard
          </h1>
          <p className="text-[12px] font-normal text-[#64748B] mt-0.5">
            Real-time supply chain health, multi-node stock, and operational throughput
          </p>
        </div>
      </div>

      {/* ROW 1: 4 Operational KPI Cards (Grid: 4 cols, gap-6) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Network Stock"
          value="142,500 Units"
          subtitle="Rs. 24.5M Valuation"
          subtitleColor="slate"
          icon={Package}
        />
        <StatCard
          title="Active Transfers"
          value="14 In Transit"
          subtitle="3 Delayed > 3 Days"
          subtitleColor="slate"
          icon={Truck}
        />
        <StatCard
          title="Pending Receipts"
          value="8 Awaiting"
          subtitle="2 Overdue | 1 Discrepancy"
          subtitleColor="slate"
          icon={Inbox}
        />
        <StatCard
          title="Inventory Alerts"
          value="24 Total"
          subtitle="18 Low Stock | 6 Expiring"
          subtitleColor="slate"
          icon={AlertTriangle}
          iconColor="text-red-500"
        />
      </div>

      {/* ROW 2: Primary vs Secondary Sales & Stock Distribution by Node (Side-by-Side) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Primary vs Secondary Chart (Takes most space: 7/12 cols) */}
        <div className="xl:col-span-7">
          <SalesChart data={MOCK_SALES_COMPARISON_DATA} />
        </div>

        {/* Stock Distribution Donut Chart (5/12 cols) */}
        <div className="xl:col-span-5">
          <NodeDistributionChart totalValue={totalStockValue || 2450000} />
        </div>
      </div>

      {/* ROW 3: Two Columns (Grid: 2 cols, 16px gap) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left Card: Aging In-Transit */}
        <div className="rounded-[10px] border border-[#E2E5EF] bg-[#FCFBFD] p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E5EF]">
            <div>
              <h2 className="text-[14px] font-semibold text-[#162B4C]">
                In-Transit Aging
              </h2>
              <p className="text-[11.5px] text-[#64748B] mt-0.5">
                Shipments currently in transit across regional corridors
              </p>
            </div>
            <Link
              href="/company-admin/transfers"
              className="text-[12px] font-medium text-[#22A2EA] hover:underline transition-colors flex items-center gap-1"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto mt-2">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-[#E2E5EF] hover:bg-transparent">
                  <TableHead className="h-8 py-1.5 px-3 text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                    Transfer ID
                  </TableHead>
                  <TableHead className="h-8 py-1.5 px-3 text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                    Route
                  </TableHead>
                  <TableHead className="h-8 py-1.5 px-3 text-[11px] font-medium text-[#64748B] uppercase tracking-wider whitespace-nowrap">
                    Dispatch Date
                  </TableHead>
                  <TableHead className="h-8 py-1.5 px-3 text-[11px] font-medium text-[#64748B] uppercase tracking-wider text-right">
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inTransitTableData.map((item) => (
                  <TableRow
                    key={item.id}
                    className="border-b border-[#E2E5EF]/60 hover:bg-[#F0F1F9]/40 transition-colors"
                  >
                    <TableCell className="font-mono font-medium text-[11.5px] text-[#162B4C] py-2.5 px-3">
                      {item.id}
                    </TableCell>
                    <TableCell className="text-[12px] text-[#162B4C] py-2.5 px-3">
                      {item.route}
                    </TableCell>
                    <TableCell className="text-[11.5px] text-[#64748B] py-2.5 px-3 whitespace-nowrap">
                      {item.date}
                    </TableCell>
                    <TableCell className="text-right py-2.5 px-3 whitespace-nowrap">
                      {item.days > 3 ? (
                        <Badge variant="delayed">
                          Delayed ({item.days}d)
                        </Badge>
                      ) : (
                        <Badge variant="normal">Normal</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Right Card: Action Required */}
        <div className="rounded-[10px] border border-[#E2E5EF] bg-[#FCFBFD] p-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E5EF]">
            <div>
              <h2 className="text-[14px] font-semibold text-[#162B4C]">
                Action Required
              </h2>
              <p className="text-[11.5px] text-[#64748B] mt-0.5">
                Priority items requiring safety stock reorder or FEFO liquidation
              </p>
            </div>
            <Link
              href="/company-admin/inventory"
              className="text-[12px] font-medium text-[#22A2EA] hover:underline transition-colors flex items-center gap-1"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto mt-2">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-[#E2E5EF] hover:bg-transparent">
                  <TableHead className="h-8 py-1.5 px-3 text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                    Product
                  </TableHead>
                  <TableHead className="h-8 py-1.5 px-3 text-[11px] font-medium text-[#64748B] uppercase tracking-wider whitespace-nowrap">
                    Location
                  </TableHead>
                  <TableHead className="h-8 py-1.5 px-3 text-[11px] font-medium text-[#64748B] uppercase tracking-wider">
                    Alert Type
                  </TableHead>
                  <TableHead className="h-8 py-1.5 px-3 text-[11px] font-medium text-[#64748B] uppercase tracking-wider text-right whitespace-nowrap">
                    Qty
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {actionRequiredData.map((item, idx) => (
                  <TableRow
                    key={idx}
                    className="border-b border-[#E2E5EF]/60 hover:bg-[#F0F1F9]/40 transition-colors"
                  >
                    <TableCell className="font-medium text-[12px] text-[#162B4C] py-2.5 px-3 max-w-[190px] truncate">
                      {item.product}
                    </TableCell>
                    <TableCell className="text-[11.5px] text-[#64748B] py-2.5 px-3 whitespace-nowrap">
                      {item.location}
                    </TableCell>
                    <TableCell className="py-2.5 px-3 whitespace-nowrap">
                      {item.type === "expiry" ? (
                        <Badge variant="delayed">{item.badgeText}</Badge>
                      ) : (
                        <Badge variant="outline">{item.badgeText}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium text-[11.5px] text-[#162B4C] py-2.5 px-3 whitespace-nowrap">
                      {item.qty}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}
