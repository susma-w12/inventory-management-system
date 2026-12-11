"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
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
  ordersSettingsSchema,
  type OrdersSettingsInput,
} from "@/lib/validations/settings";

function toOrdersDefaults(
  settings: CompanySettingsPayload["settings"]
): OrdersSettingsInput {
  return {
    autoApprovePrimaryOrders: settings.autoApprovePrimaryOrders ?? false,
    purchaseOrderPrefix: settings.purchaseOrderPrefix || "PO",
  };
}

export function OrdersSettingsSection({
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
  } = useForm<OrdersSettingsInput>({
    resolver: zodResolver(ordersSettingsSchema),
    defaultValues: toOrdersDefaults(initialData.settings),
  });

  const { isSaving, toast, dismissToast, saveSection } =
    useSettingsSectionSave("orders", isDirty);

  const onSubmit = async (values: OrdersSettingsInput) => {
    if (!canEdit) return;
    await saveSection(values, (updated) => {
      reset(toOrdersDefaults(updated.settings));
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
        id="orders-settings-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <SettingsCard
          title="Primary Purchase Order Policies"
          description="Control how incoming distributor purchase orders are numbered and approved."
        >
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <FormField
                id="orders-poPrefix"
                label="Primary PO Number Prefix"
                helperText="Prefix used when distributors submit new primary purchase orders (e.g. PO-20261210-1234)."
                error={errors.purchaseOrderPrefix?.message}
              >
                <input
                  id="orders-poPrefix"
                  type="text"
                  maxLength={10}
                  disabled={!canEdit}
                  className={settingsInputClass}
                  {...register("purchaseOrderPrefix")}
                />
              </FormField>
            </div>

            <Controller
              name="autoApprovePrimaryOrders"
              control={control}
              render={({ field }) => (
                <ToggleRow
                  id="orders-autoApprove"
                  label="Auto-Approve Incoming Primary Orders"
                  description="When enabled, primary purchase orders submitted by connected distributors skip the SUBMITTED review queue and enter APPROVED status immediately."
                  checked={field.value}
                  onChange={field.onChange}
                  disabled={!canEdit}
                  badge={field.value ? "Auto-Approved" : undefined}
                />
              )}
            />
          </div>
        </SettingsCard>
      </form>

      <UnsavedChangesBar
        visible={canEdit && isDirty}
        isSaving={isSaving}
        formId="orders-settings-form"
        onDiscard={() => reset()}
      />
    </SettingsLayout>
  );
}
