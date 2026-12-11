"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  FormField,
  settingsInputClass,
} from "@/components/company-admin/settings/FormField";
import { ReadOnlyBadge } from "@/components/company-admin/settings/ReadOnlyBadge";
import { SettingsCard } from "@/components/company-admin/settings/SettingsCard";
import { SettingsLayout } from "@/components/company-admin/settings/SettingsLayout";
import { UnsavedChangesBar } from "@/components/company-admin/settings/UnsavedChangesBar";
import { useSettingsSectionSave } from "@/components/company-admin/settings/useSettingsSectionSave";
import type { CompanySettingsPayload } from "@/lib/company-admin/settings";
import {
  transfersSettingsSchema,
  type TransfersSettingsInput,
} from "@/lib/validations/settings";

function toTransfersDefaults(
  settings: CompanySettingsPayload["settings"]
): TransfersSettingsInput {
  return {
    transferAgingDays: settings.transferAgingDays ?? 3,
    transferNumberPrefix: settings.transferNumberPrefix || "TRF",
  };
}

export function TransfersSettingsSection({
  initialData,
  canEdit,
}: {
  initialData: CompanySettingsPayload;
  canEdit: boolean;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<TransfersSettingsInput>({
    resolver: zodResolver(transfersSettingsSchema),
    defaultValues: toTransfersDefaults(initialData.settings),
  });

  const { isSaving, toast, dismissToast, saveSection } =
    useSettingsSectionSave("transfers", isDirty);

  const onSubmit = async (values: TransfersSettingsInput) => {
    if (!canEdit) return;
    await saveSection(values, (updated) => {
      reset(toTransfersDefaults(updated.settings));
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
        id="transfers-settings-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <SettingsCard
          title="Stock Transfer Policies"
          description="Configure transfer aging SLA alerts and document numbering prefixes."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField
              id="transfers-agingDays"
              label="In-Transit Aging Threshold (Days)"
              helperText="Transfers remaining IN_TRANSIT longer than this threshold are flagged as delayed on the dashboard."
              error={errors.transferAgingDays?.message}
            >
              <input
                id="transfers-agingDays"
                type="number"
                min={1}
                max={90}
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("transferAgingDays", { valueAsNumber: true })}
              />
            </FormField>

            <FormField
              id="transfers-prefix"
              label="Transfer Number Prefix"
              helperText="Prefix used when auto-generating new transfer numbers (e.g. TRF-20261210-1234)."
              error={errors.transferNumberPrefix?.message}
            >
              <input
                id="transfers-prefix"
                type="text"
                maxLength={10}
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("transferNumberPrefix")}
              />
            </FormField>
          </div>
        </SettingsCard>

        <SettingsCard
          title="System & Ledger Invariants"
          description="Core security and accounting invariants enforced at the database layer."
          action={<ReadOnlyBadge label="System Enforced" />}
        >
          <div className="divide-y divide-gray-100">
            <div className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Ledger Immutability
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  All stock movements are recorded as immutable ledger entries;
                  corrections require compensating adjustments.
                </p>
              </div>
              <ReadOnlyBadge label="Strict Append-Only (Database Triggers)" />
            </div>

            <div className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Retailer Privacy Isolation
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Retailer profiles, beat assignments, and secondary billing
                  remain strictly isolated to their owning distributor.
                </p>
              </div>
              <ReadOnlyBadge label="Distributor-Owned (Hidden from Principal)" />
            </div>
          </div>
        </SettingsCard>
      </form>

      <UnsavedChangesBar
        visible={canEdit && isDirty}
        isSaving={isSaving}
        formId="transfers-settings-form"
        onDiscard={() => reset()}
      />
    </SettingsLayout>
  );
}
