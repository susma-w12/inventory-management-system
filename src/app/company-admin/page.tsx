import React from "react";
import Link from "next/link";
import {
  Package,
  Truck,
  Inbox,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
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
import { getCompanyAdminDashboardData } from "@/lib/company-admin/dashboard";
import { requireCompanyAdminContext } from "@/lib/company-admin/warehouses";

export const dynamic = "force-dynamic";

function formatShortValuation(amountNpr: number): string {
  if (amountNpr >= 1_000_000) {
    return `Rs. ${(amountNpr / 1_000_000).toFixed(2)}M Valuation`;
  }
  if (amountNpr >= 1_000) {
    return `Rs. ${(amountNpr / 1_000).toFixed(1)}K Valuation`;
  }
  return `Rs. ${amountNpr.toLocaleString()} Valuation`;
}

export default async function CompanyAdminDashboard() {
  const auth = await requireCompanyAdminContext();

  if (!auth.ok) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-800">
        {auth.error}
      </div>
    );
  }

  const data = await getCompanyAdminDashboardData(auth.organizationId);

  return (
    <div className="space-y-4">
      {/* Page Header */}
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

      {/* ROW 1: 4 Operational KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Network Stock"
          value={`${data.totalNetworkUnits.toLocaleString()} Units`}
          subtitle={formatShortValuation(data.totalStockValueNpr)}
          subtitleColor="slate"
          icon={Package}
        />
        <StatCard
          title="Active Transfers"
          value={`${data.activeTransfersCount} In Transit`}
          subtitle={`${data.delayedTransfersCount} Delayed > 3 Days`}
          subtitleColor="slate"
          icon={Truck}
        />
        <StatCard
          title="Pending Receipts"
          value={`${data.pendingReceiptsCount} Awaiting`}
          subtitle={`${data.discrepancyReceiptsCount} Discrepancy`}
          subtitleColor="slate"
          icon={Inbox}
        />
        <StatCard
          title="Inventory Alerts"
          value={`${data.inventoryAlertsCount} Total`}
          subtitle={`${data.lowStockAlertsCount} Low Stock | ${data.expiringAlertsCount} Expiring`}
          subtitleColor="slate"
          icon={AlertTriangle}
          iconColor="text-red-500"
        />
      </div>

      {/* ROW 2: Primary vs Secondary Sales & Stock Distribution by Node */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7">
          <SalesChart data={data.salesComparison} />
        </div>

        <div className="xl:col-span-5">
          <NodeDistributionChart
            totalValue={data.totalStockValueNpr}
            nodes={data.nodeDistribution}
          />
        </div>
      </div>

      {/* ROW 3: Two Columns */}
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
                {data.inTransitAging.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-8 text-center text-xs text-slate-400"
                    >
                      No transfers currently in transit.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.inTransitAging.map((item) => (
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
                  ))
                )}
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
                {data.actionRequired.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-8 text-center text-xs text-slate-400"
                    >
                      No low-stock or expiry alerts at this time.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.actionRequired.map((item, idx) => (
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
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}
