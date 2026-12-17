"use client";

import React, { useState, useSyncExternalStore } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { formatNPR } from "@/lib/utils";

interface NodeDataPoint {
  id: string;
  name: string;
  shortName: string;
  value: number;
  cases: string;
  color: string;
}

interface NodeDistributionChartProps {
  totalValue?: number;
  nodes?: NodeDataPoint[];
}

export function NodeDistributionChart({
  totalValue,
  nodes,
}: NodeDistributionChartProps) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [hoveredNode, setHoveredNode] = useState<NodeDataPoint | null>(null);

  // Cohesive enterprise color scheme: Navy (#162B4C), Sky Blue (#22A2EA), Slate Indigo (#6366F1)
  const data: NodeDataPoint[] = nodes ?? [
    {
      id: "central",
      name: "Central Warehouse",
      shortName: "Central Godown",
      value: 0,
      cases: "0 Cases",
      color: "#162B4C", // Navy
    },
    {
      id: "depots",
      name: "Regional Depots",
      shortName: "Regional Depots",
      value: 0,
      cases: "0 Cases",
      color: "#22A2EA", // Sky Blue
    },
    {
      id: "distributors",
      name: "Distributor Warehouses",
      shortName: "Distributors",
      value: 0,
      cases: "0 Cases",
      color: "#6366F1", // Slate Indigo
    },
  ];

  const totalSum = data.reduce((acc, d) => acc + d.value, 0);
  const displayTotal = totalValue !== undefined ? totalValue : totalSum;
  const totalCases = data.reduce(
    (acc, d) => acc + (Number(d.cases.replace(/[^0-9.-]/g, "")) || 0),
    0,
  );
  const stockedNodeCount = data.filter((d) => d.value > 0).length;
  const percentOfTotal = (value: number) =>
    totalSum > 0 ? ((value / totalSum) * 100).toFixed(1) : "0.0";

  return (
    <div className="h-[310px] rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
      {/* HEADER */}
      <div>
        <h2 className="text-sm font-semibold text-slate-900">
          Stock Distribution by Node
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Capital allocation across Central, Regional Depots, and Distributors
        </p>
      </div>

      {/* CONTENT: Donut & Clean Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 my-auto">
        {/* Donut Chart with Dynamic Non-Colliding Center Display */}
        <div className="relative h-[180px] sm:col-span-5 flex items-center justify-center">
          {mounted ? (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={78}
                    paddingAngle={3}
                    dataKey="value"
                    onMouseEnter={(_, index) => setHoveredNode(data[index])}
                    onMouseLeave={() => setHoveredNode(null)}
                  >
                    {data.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                        className="cursor-pointer transition-opacity duration-150"
                        opacity={
                          hoveredNode === null || hoveredNode.id === entry.id
                            ? 1
                            : 0.55
                        }
                      />
                    ))}
                  </Pie>
                  {/* Floating tooltip removed to prevent any collision with center text */}
                </PieChart>
              </ResponsiveContainer>

              {/* Dynamic Center Display: Updates seamlessly on hover with zero overlap/collision */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-2 text-center transition-all duration-150">
                {hoveredNode ? (
                  <>
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider truncate max-w-[100px]"
                      style={{ color: hoveredNode.color }}
                    >
                      {hoveredNode.shortName}
                    </span>
                    <span className="text-base font-bold tracking-tight text-slate-900 leading-none mt-1">
                      {formatNPR(hoveredNode.value)}
                    </span>
                    <span className="text-[10.5px] font-medium text-slate-500 mt-1">
                      {percentOfTotal(hoveredNode.value)}% • {hoveredNode.cases}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      Total Network
                    </span>
                    <span className="text-lg font-bold tracking-tight text-slate-900 leading-none mt-1">
                      {formatNPR(displayTotal)}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-1 font-medium">
                      {totalCases.toLocaleString()} Cases
                    </span>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              Loading distribution chart...
            </div>
          )}
        </div>

        {/* Breakdown Legend List */}
        <div className="sm:col-span-7 space-y-2">
          {data.map((node) => {
            const percent = percentOfTotal(node.value);
            const isHovered = hoveredNode?.id === node.id;

            return (
              <div
                key={node.name}
                onMouseEnter={() => setHoveredNode(node)}
                onMouseLeave={() => setHoveredNode(null)}
                className={`flex items-center justify-between p-2 rounded-lg border text-xs transition-all cursor-pointer ${
                  isHovered
                    ? "bg-slate-50 border-slate-300 shadow-2xs"
                    : "border-slate-100 bg-slate-50/70 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: node.color }}
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 text-xs truncate">
                      {node.name}
                    </p>
                    <p className="text-slate-500 text-[10.5px] truncate">{node.cases}</p>
                  </div>
                </div>
                <div className="text-right shrink-0 pl-2">
                  <p className="font-semibold text-slate-900 text-xs">
                    {formatNPR(node.value)}
                  </p>
                  <p className="text-slate-500 text-[10.5px] font-medium">{percent}%</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* FOOTER */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span>
          {stockedNodeCount} of {data.length} Node Levels Stocked
        </span>
        <span className="font-medium text-slate-700">
          {totalCases.toLocaleString()} Cases Total
        </span>
      </div>
    </div>
  );
}
