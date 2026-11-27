"use client";

import React from "react";
import { Settings, Shield, Clock, Globe } from "lucide-react";
import { MOCK_BUSINESS } from "@/lib/mockData";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">System Configuration</h1>
            <p className="text-xs text-gray-500">
              Tenant specifications and multi-node operational parameters.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-600" />
            Tenant Localization
          </h2>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Principal Tenant</span>
              <span className="font-semibold text-gray-900">{MOCK_BUSINESS.Name}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">PAN / VAT Registration</span>
              <span className="font-mono font-semibold text-gray-900">{MOCK_BUSINESS.PAN_VAT}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Default Currency</span>
              <span className="font-semibold text-gray-900">{MOCK_BUSINESS.Currency} (Nepalese Rupee)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Official Timezone</span>
              <span className="font-semibold text-emerald-700 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {MOCK_BUSINESS.Timezone} (+05:45)
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600" />
            Ledger &amp; Transfer Policies
          </h2>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Ledger Immutability</span>
              <span className="font-medium text-emerald-700">Strict Append-Only (Triggers enforced)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Aging In-Transit Threshold</span>
              <span className="font-medium text-amber-700">3 Days (Configurable)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Retailer Privacy Isolation</span>
              <span className="font-medium text-gray-900">Distributor-owned (Hidden from Principal)</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500">Quantity Storage</span>
              <span className="font-medium text-gray-900">Base Unit (Decimal 3 places)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
