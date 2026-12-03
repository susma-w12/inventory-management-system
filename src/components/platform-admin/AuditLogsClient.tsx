"use client";

import React, { useMemo, useState } from "react";
import { Search, Eye, ScrollText, Download, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/Sheet";

export interface SerializedAuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  organizationName: string | null;
  actorName: string;
  actorEmail: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: unknown;
  createdAt: string;
}

function escapeCsvField(value: unknown): string {
  const str = value == null ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AuditLogsClient({
  initialLogs,
  initialHasMore = false,
}: {
  initialLogs: SerializedAuditLog[];
  initialHasMore?: boolean;
}) {
  const [logs, setLogs] = useState<SerializedAuditLog[]>(initialLogs);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [actionFilter, setActionFilter] = useState("ALL");
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [actorQuery, setActorQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedLog, setSelectedLog] = useState<SerializedAuditLog | null>(null);

  const actions = useMemo(
    () => Array.from(new Set(logs.map((l) => l.action))).sort(),
    [logs]
  );

  const entityTypes = useMemo(
    () => Array.from(new Set(logs.map((l) => l.entityType))).sort(),
    [logs]
  );

  const filtered = useMemo(() => {
    const q = actorQuery.trim().toLowerCase();
    const fromTime = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null;
    const toTime = toDate ? new Date(`${toDate}T23:59:59`).getTime() : null;

    return logs.filter((log) => {
      if (actionFilter !== "ALL" && log.action !== actionFilter) return false;
      if (entityFilter !== "ALL" && log.entityType !== entityFilter) return false;

      if (q) {
        const matchesActor =
          log.actorName.toLowerCase().includes(q) ||
          (log.actorEmail && log.actorEmail.toLowerCase().includes(q)) ||
          log.entityId.toLowerCase().includes(q) ||
          (log.organizationName &&
            log.organizationName.toLowerCase().includes(q));
        if (!matchesActor) return false;
      }

      const logTime = new Date(log.createdAt).getTime();
      if (fromTime !== null && logTime < fromTime) return false;
      if (toTime !== null && logTime > toTime) return false;

      return true;
    });
  }, [logs, actionFilter, entityFilter, actorQuery, fromDate, toDate]);

  async function handleLoadMore() {
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/platform-admin/audit-logs?skip=${logs.length}&take=250`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.logs)) {
        setLogs((prev) => [...prev, ...data.logs]);
        setHasMore(Boolean(data.hasMore));
      }
    } finally {
      setLoadingMore(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      "Timestamp",
      "Actor Name",
      "Actor Email",
      "Action",
      "Entity Type",
      "Entity ID",
      "Organization",
      "IP Address",
      "Metadata",
    ];
    const lines = [
      headers.join(","),
      ...filtered.map((log) =>
        [
          escapeCsvField(log.createdAt),
          escapeCsvField(log.actorName),
          escapeCsvField(log.actorEmail ?? ""),
          escapeCsvField(log.action),
          escapeCsvField(log.entityType),
          escapeCsvField(log.entityId),
          escapeCsvField(log.organizationName ?? ""),
          escapeCsvField(log.ipAddress ?? ""),
          escapeCsvField(JSON.stringify(log.metadata ?? {})),
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexora-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Audit Logs
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Read-only activity history of platform administration actions and entity state changes.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={filtered.length === 0}
          onClick={handleExportCsv}
          className="h-8 text-xs self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5 mr-1.5" />
          Export CSV ({filtered.length})
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          aria-label="Filter by action"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
        >
          <option value="ALL">All Actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a.replace(/_/g, " ")}
            </option>
          ))}
        </select>

        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          aria-label="Filter by entity type"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
        >
          <option value="ALL">All Entity Types</option>
          {entityTypes.map((et) => (
            <option key={et} value={et}>
              {et}
            </option>
          ))}
        </select>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={actorQuery}
            onChange={(e) => setActorQuery(e.target.value)}
            placeholder="Filter by actor or record..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
          />
        </div>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          aria-label="From date"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
        />

        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          aria-label="To date"
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30"
        />
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No audit log entries match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity Type</th>
                  <th className="px-4 py-3">Affected Record</th>
                  <th className="px-4 py-3 text-right">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {log.actorName}
                      </div>
                      {log.actorEmail && (
                        <div className="text-[11px] text-slate-400">
                          {log.actorEmail}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">
                        {log.action.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {log.entityType}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-[11px] text-slate-600">
                        {log.entityId}
                      </div>
                      {log.organizationName && (
                        <div className="text-[11px] text-slate-400">
                          Org: {log.organizationName}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedLog(log)}
                        className="h-7 px-2.5 text-xs"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {hasMore && (
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500">
            <span>Loaded {logs.length} audit entries</span>
            <Button
              variant="outline"
              size="sm"
              disabled={loadingMore}
              onClick={handleLoadMore}
              className="h-7 px-3 text-xs"
            >
              {loadingMore && (
                <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
              )}
              Load Older Logs
            </Button>
          </div>
        )}
      </div>

      {/* Log Detail Drawer */}
      <Sheet
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? selectedLog.action.replace(/_/g, " ") : "Audit Entry"}
        description={
          selectedLog ? new Date(selectedLog.createdAt).toLocaleString() : undefined
        }
        width="lg"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 mb-2">
                <ScrollText className="w-4 h-4 text-[#22A2EA]" />
                Event Summary
              </div>
              <div>
                <span className="text-slate-400">Actor: </span>
                <span className="font-medium text-slate-800">
                  {selectedLog.actorName}
                  {selectedLog.actorEmail ? ` (${selectedLog.actorEmail})` : ""}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Entity: </span>
                <span className="font-mono text-slate-800">
                  {selectedLog.entityType} / {selectedLog.entityId}
                </span>
              </div>
              {selectedLog.organizationName && (
                <div>
                  <span className="text-slate-400">Organization: </span>
                  <span>{selectedLog.organizationName}</span>
                </div>
              )}
              {selectedLog.ipAddress && (
                <div>
                  <span className="text-slate-400">IP Address: </span>
                  <span className="font-mono">{selectedLog.ipAddress}</span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-slate-700">Metadata Payload</div>
              <pre className="rounded-lg border border-slate-200 bg-slate-900 text-slate-100 p-3.5 text-[11px] overflow-x-auto">
                {JSON.stringify(selectedLog.metadata ?? {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
