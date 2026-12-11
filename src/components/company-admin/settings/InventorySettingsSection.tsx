"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  FormField,
  settingsInputClass,
} from "@/components/company-admin/settings/FormField";
import { SettingsCard } from "@/components/company-admin/settings/SettingsCard";
import { SettingsLayout } from "@/components/company-admin/settings/SettingsLayout";
import { ToggleRow } from "@/components/company-admin/settings/ToggleRow";
import { UnsavedChangesBar } from "@/components/company-admin/settings/UnsavedChangesBar";
import { useSettingsSectionSave } from "@/components/company-admin/settings/useSettingsSectionSave";
import type { CompanySettingsPayload } from "@/lib/company-admin/settings";
import {
  inventorySettingsSchema,
  SUPPORTED_UNITS,
  type InventorySettingsInput,
} from "@/lib/validations/settings";

const UNIT_LABELS: Record<(typeof SUPPORTED_UNITS)[number], string> = {
  piece: "Piece (pcs)",
  case: "Case",
  carton: "Carton",
  kg: "Kilogram (kg)",
  litre: "Litre (L)",
};

function toInventoryDefaults(
  settings: CompanySettingsPayload["settings"]
): InventorySettingsInput {
  const allowed = settings.allowedUnits.filter((u) =>
    SUPPORTED_UNITS.includes(u as (typeof SUPPORTED_UNITS)[number])
  ) as InventorySettingsInput["allowedUnits"];

  return {
    defaultBaseUnit: SUPPORTED_UNITS.includes(
      settings.defaultBaseUnit as (typeof SUPPORTED_UNITS)[number]
    )
      ? (settings.defaultBaseUnit as InventorySettingsInput["defaultBaseUnit"])
      : "piece",
    allowedUnits: allowed.length > 0 ? allowed : ["piece", "case"],
    quantityDecimalPrecision: settings.quantityDecimalPrecision ?? 3,
    lowStockThresholdCases: settings.lowStockThresholdCases ?? 10,
    expiryWarningDays: settings.expiryWarningDays ?? 90,
    expiryCriticalDays: settings.expiryCriticalDays ?? 30,
    allowNegativeStock: settings.allowNegativeStock ?? false,
  };
}

export function InventorySettingsSection({
  initialData,
  canEdit,
}: {
  initialData: CompanySettingsPayload;
  canEdit: boolean;
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<InventorySettingsInput>({
    resolver: zodResolver(inventorySettingsSchema),
    defaultValues: toInventoryDefaults(initialData.settings),
  });

  const allowedUnits = useWatch({ control, name: "allowedUnits" });

  const { isSaving, toast, dismissToast, saveSection } =
    useSettingsSectionSave("inventory", isDirty);

  const onSubmit = async (values: InventorySettingsInput) => {
    if (!canEdit) return;
    await saveSection(values, (updated) => {
      reset(toInventoryDefaults(updated.settings));
    });
  };

  return (
    <SettingsLayout
      hasUnsavedChanges={isDirty}
      canEdit={canEdit}
      toast={toast}
      onDismissToast={dismissToast}
    >
      <form
        id="inventory-settings-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <SettingsCard
          title="Units & Quantity Precision"
          description="Default base unit, allowed catalog units, and display decimal precision."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField
              id="inv-defaultBaseUnit"
              label="Default Base Unit"
              helperText="Default smallest stock-keeping unit for new catalog variants."
              error={errors.defaultBaseUnit?.message}
            >
              <select
                id="inv-defaultBaseUnit"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("defaultBaseUnit")}
              >
                {SUPPORTED_UNITS.map((unit) => (
                  <option
                    key={unit}
                    value={unit}
                    disabled={!allowedUnits.includes(unit)}
                  >
                    {UNIT_LABELS[unit]}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="inv-decimalPrecision"
              label="Quantity Display Precision"
              helperText="Database stores exact decimals; controls UI rounding (0–3 places)."
              error={errors.quantityDecimalPrecision?.message}
            >
              <select
                id="inv-decimalPrecision"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("quantityDecimalPrecision", {
                  valueAsNumber: true,
                })}
              >
                <option value={0}>0 decimal places (Whole units)</option>
                <option value={1}>1 decimal place</option>
                <option value={2}>2 decimal places</option>
                <option value={3}>3 decimal places (Default)</option>
              </select>
            </FormField>

            <div className="md:col-span-2 space-y-2">
              <span className="block text-sm font-medium text-gray-700">
                Allowed Catalog Units
              </span>
              <Controller
                name="allowedUnits"
                control={control}
                render={({ field }) => (
                  <div className="flex flex-wrap gap-2.5">
                    {SUPPORTED_UNITS.map((unit) => {
                      const checked = field.value.includes(unit);
                      return (
                        <label
                          key={unit}
                          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                            checked
                              ? "border-[#22A2EA]/40 bg-[#22A2EA]/10 text-[#162B4C]"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          } ${!canEdit ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                        >
                          <input
                            type="checkbox"
                            disabled={!canEdit}
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                field.onChange([...field.value, unit]);
                              } else {
                                field.onChange(
                                  field.value.filter((u) => u !== unit)
                                );
                              }
                            }}
                            className="h-4 w-4 rounded border-slate-300 text-[#162B4C] focus:ring-[#162B4C]"
                          />
                          <span>{UNIT_LABELS[unit]}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              />
              {errors.allowedUnits?.message ? (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {errors.allowedUnits.message}
                </p>
              ) : (
                <p className="text-xs text-gray-500">
                  Unit conversions per SKU are configured inside the Product
                  Catalog.
                </p>
              )}
            </div>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Stock Alerts & Negative Stock Policy"
          description="Control dashboard low-stock thresholds, batch expiry alerts, and adjustment guardrails."
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
            <FormField
              id="inv-lowStock"
              label="Low-Stock Threshold (Cases)"
              helperText="Used when a warehouse balance has no SKU-specific reorder level."
              error={errors.lowStockThresholdCases?.message}
            >
              <input
                id="inv-lowStock"
                type="number"
                min={1}
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("lowStockThresholdCases", {
                  valueAsNumber: true,
                })}
              />
            </FormField>

            <FormField
              id="inv-expiryWarning"
              label="Near-Expiry Warning (Days)"
              helperText="Flag batches expiring within this window on dashboard & reports."
              error={errors.expiryWarningDays?.message}
            >
              <input
                id="inv-expiryWarning"
                type="number"
                min={7}
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("expiryWarningDays", { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              id="inv-expiryCritical"
              label="Critical Expiry Alert (Days)"
              helperText="Must be strictly less than the near-expiry warning window."
              error={errors.expiryCriticalDays?.message}
            >
              <input
                id="inv-expiryCritical"
                type="number"
                min={1}
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("expiryCriticalDays", { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <Controller
            name="allowNegativeStock"
            control={control}
            render={({ field }) => (
              <ToggleRow
                id="inv-allowNegativeStock"
                label="Allow Negative Stock Adjustments"
                description="When enabled, manual stock removals and damage write-offs can deduct below zero available balance. Transfers and dispatches still require available stock."
                checked={field.value}
                onChange={field.onChange}
                disabled={!canEdit}
                badge={field.value ? "Permissive" : undefined}
              />
            )}
          />
        </SettingsCard>
      </form>

      <UnsavedChangesBar
        visible={canEdit && isDirty}
        isSaving={isSaving}
        formId="inventory-settings-form"
        onDiscard={() => reset()}
      />
    </SettingsLayout>
  );
}
