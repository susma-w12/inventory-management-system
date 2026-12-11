"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  FormField,
  settingsInputClass,
} from "@/components/company-admin/settings/FormField";
import { SettingsCard } from "@/components/company-admin/settings/SettingsCard";
import { SettingsLayout } from "@/components/company-admin/settings/SettingsLayout";
import { UnsavedChangesBar } from "@/components/company-admin/settings/UnsavedChangesBar";
import { useSettingsSectionSave } from "@/components/company-admin/settings/useSettingsSectionSave";
import type { CompanySettingsPayload } from "@/lib/company-admin/settings";
import {
  regionalSettingsSchema,
  SUPPORTED_CURRENCIES,
  SUPPORTED_DATE_CALENDARS,
  SUPPORTED_DATE_FORMATS,
  SUPPORTED_NUMBER_FORMATS,
  SUPPORTED_TIMEZONES,
  type RegionalSettingsInput,
} from "@/lib/validations/settings";

const FISCAL_MONTH_OPTIONS = [
  { value: 4, label: "April (Month 4)" },
  { value: 7, label: "Shrawan / July (Month 7 — Nepal Fiscal Year)" },
  { value: 1, label: "January (Month 1)" },
  { value: 10, label: "October (Month 10)" },
];

function toRegionalDefaults(
  settings: CompanySettingsPayload["settings"]
): RegionalSettingsInput {
  return {
    currency:
      (SUPPORTED_CURRENCIES.includes(
        settings.currency as (typeof SUPPORTED_CURRENCIES)[number]
      )
        ? settings.currency
        : "NPR") as RegionalSettingsInput["currency"],
    timezone: settings.timezone || "Asia/Kathmandu",
    dateCalendar:
      settings.dateCalendar === "BS" ? "BS" : "AD",
    dateFormat:
      (SUPPORTED_DATE_FORMATS.includes(
        settings.dateFormat as (typeof SUPPORTED_DATE_FORMATS)[number]
      )
        ? settings.dateFormat
        : "YYYY-MM-DD") as RegionalSettingsInput["dateFormat"],
    numberFormat:
      settings.numberFormat === "en-US" ? "en-US" : "en-NP",
    fiscalYearStartMonth: settings.fiscalYearStartMonth ?? 4,
  };
}

export function RegionalSettingsSection({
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
  } = useForm<RegionalSettingsInput>({
    resolver: zodResolver(regionalSettingsSchema),
    defaultValues: toRegionalDefaults(initialData.settings),
  });

  const { isSaving, toast, dismissToast, saveSection } =
    useSettingsSectionSave("regional", isDirty);

  const onSubmit = async (values: RegionalSettingsInput) => {
    if (!canEdit) return;
    await saveSection(values, (updated) => {
      reset(toRegionalDefaults(updated.settings));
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
        id="regional-settings-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <SettingsCard
          title="Regional & Localization"
          description="Configure currency, Nepal timezone, date calendar, number grouping, and fiscal year start."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField
              id="regional-currency"
              label="Default Currency"
              helperText="Primary valuation currency across inventory and primary orders."
              error={errors.currency?.message}
            >
              <select
                id="regional-currency"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("currency")}
              >
                {SUPPORTED_CURRENCIES.map((curr) => (
                  <option key={curr} value={curr}>
                    {curr === "NPR"
                      ? "NPR (Nepalese Rupee — Rs.)"
                      : curr === "INR"
                        ? "INR (Indian Rupee)"
                        : "USD (US Dollar)"}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="regional-timezone"
              label="Timezone"
              helperText="Used for operational timestamps and daily date cutoffs."
              error={errors.timezone?.message}
            >
              <select
                id="regional-timezone"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("timezone")}
              >
                {SUPPORTED_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="regional-dateCalendar"
              label="Date Calendar Preference"
              helperText="Choose Gregorian (AD) or Bikram Sambat (BS) display mode."
              error={errors.dateCalendar?.message}
            >
              <select
                id="regional-dateCalendar"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("dateCalendar")}
              >
                {SUPPORTED_DATE_CALENDARS.map((cal) => (
                  <option key={cal} value={cal}>
                    {cal === "AD" ? "AD (Gregorian)" : "BS (Bikram Sambat)"}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="regional-dateFormat"
              label="Date Format"
              helperText="Applied to formatted report and ledger dates."
              error={errors.dateFormat?.message}
            >
              <select
                id="regional-dateFormat"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("dateFormat")}
              >
                {SUPPORTED_DATE_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="regional-numberFormat"
              label="Number Grouping Format"
              helperText="South Asian (lakh/crore: 12,34,567) vs International (1,234,567)."
              error={errors.numberFormat?.message}
            >
              <select
                id="regional-numberFormat"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("numberFormat")}
              >
                {SUPPORTED_NUMBER_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt === "en-NP"
                      ? "Nepal / South Asian (12,34,567)"
                      : "International (1,234,567)"}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="regional-fiscalYear"
              label="Fiscal Year Start Month"
              helperText="Shrawan 1 (Month 7) aligns with the Nepal fiscal calendar."
              error={errors.fiscalYearStartMonth?.message}
            >
              <select
                id="regional-fiscalYear"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("fiscalYearStartMonth", { valueAsNumber: true })}
              >
                {FISCAL_MONTH_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </SettingsCard>
      </form>

      <UnsavedChangesBar
        visible={canEdit && isDirty}
        isSaving={isSaving}
        formId="regional-settings-form"
        onDiscard={() => reset()}
      />
    </SettingsLayout>
  );
}
