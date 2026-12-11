"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { useAuthUserActions } from "@/components/auth/AuthUserContext";
import { buildOrganizationLogoUrl } from "@/lib/organization-logo";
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
  profileSettingsSchema,
  type ProfileSettingsInput,
} from "@/lib/validations/settings";

function toProfileDefaults(
  org: CompanySettingsPayload["organization"]
): ProfileSettingsInput {
  return {
    name: org.name ?? "",
    legalName: org.legalName ?? "",
    panVat: org.panVat ?? "",
    registrationNumber: org.registrationNumber ?? "",
    address: org.address ?? "",
    city: org.city ?? "",
    territory: org.territory ?? "",
    country: org.country || "Nepal",
    phone: org.phone ?? "",
    email: org.email ?? "",
    website: org.website ?? "",
    authorizedContactName: org.authorizedContactName ?? "",
    authorizedContactPhone: org.authorizedContactPhone ?? "",
    authorizedContactEmail: org.authorizedContactEmail ?? "",
  };
}

export function ProfileSettingsSection({
  initialData,
  canEdit,
}: {
  initialData: CompanySettingsPayload;
  canEdit: boolean;
}) {
  const router = useRouter();
  const { updateOrganizationLogo } = useAuthUserActions();
  const [logoUrl, setLogoUrl] = useState<string | null>(
    initialData.organization.logoUrl
  );
  const [isLogoBusy, setIsLogoBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileSettingsInput>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: toProfileDefaults(initialData.organization),
  });

  const { isSaving, toast, setToast, dismissToast, saveSection } =
    useSettingsSectionSave("profile", isDirty);

  const onSubmit = async (values: ProfileSettingsInput) => {
    if (!canEdit) return;
    await saveSection(values, (updated) => {
      reset(toProfileDefaults(updated.organization));
      setLogoUrl(updated.organization.logoUrl);
    });
  };

  const handleLogoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file || !canEdit) return;

    setIsLogoBusy(true);
    setToast(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/company-admin/settings/logo", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        logoStoragePath?: string | null;
        logoUrl?: string | null;
        error?: string;
      };
      if (!res.ok) {
        setToast({
          type: "error",
          message: json.error ?? "Failed to upload company logo.",
        });
        return;
      }
      setLogoUrl(json.logoUrl ?? null);
      updateOrganizationLogo(buildOrganizationLogoUrl(json.logoStoragePath));
      router.refresh();
      setToast({
        type: "success",
        message: "Company logo updated.",
      });
    } catch {
      setToast({
        type: "error",
        message: "Network error while uploading logo.",
      });
    } finally {
      setIsLogoBusy(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleLogoRemove = async () => {
    if (!canEdit || !logoUrl) return;
    setIsLogoBusy(true);
    setToast(null);
    try {
      const res = await fetch("/api/company-admin/settings/logo", {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setToast({
          type: "error",
          message: json.error ?? "Failed to remove company logo.",
        });
        return;
      }
      setLogoUrl(null);
      updateOrganizationLogo(null);
      router.refresh();
      setToast({
        type: "success",
        message: "Company logo removed.",
      });
    } catch {
      setToast({
        type: "error",
        message: "Network error while removing logo.",
      });
    } finally {
      setIsLogoBusy(false);
    }
  };

  return (
    <SettingsLayout
      hasUnsavedChanges={isDirty}
      canEdit={canEdit}
      toast={toast}
      onDismissToast={dismissToast}
    >
      <form
        id="profile-settings-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <SettingsCard
          title="Company Brand & Logo"
          description="Upload your Principal company mark shown in company profile records."
          action={
            <span className="inline-flex items-center rounded-md bg-gray-100 px-2.5 py-1 text-xs font-mono text-gray-600">
              Code: {initialData.organization.code}
            </span>
          }
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="h-20 w-20 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt="Company logo preview"
                  className="h-full w-full object-contain p-1.5"
                />
              ) : (
                <Building2 className="h-8 w-8 text-gray-400" />
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  disabled={!canEdit || isLogoBusy}
                  onChange={handleLogoUpload}
                  className="hidden"
                  id="company-logo-upload"
                />
                <button
                  type="button"
                  disabled={!canEdit || isLogoBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLogoBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  {logoUrl ? "Replace Logo" : "Upload Logo"}
                </button>

                {logoUrl ? (
                  <button
                    type="button"
                    disabled={!canEdit || isLogoBusy}
                    onClick={handleLogoRemove}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Remove
                  </button>
                ) : null}
              </div>
              <p className="text-xs text-gray-500">
                PNG or JPG up to 2 MB. Stored privately in Supabase Storage.
              </p>
            </div>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Company Identity & Tax Registration"
          description="Official display name, legal registration, and Nepal PAN/VAT identifiers."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField
              id="profile-name"
              label="Display Name"
              required
              helperText="Shown across dashboards, primary orders, and transfers."
              error={errors.name?.message}
            >
              <input
                id="profile-name"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("name")}
              />
            </FormField>

            <FormField
              id="profile-legalName"
              label="Legal / Registered Name"
              helperText="Official registered entity name."
              error={errors.legalName?.message}
            >
              <input
                id="profile-legalName"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("legalName")}
              />
            </FormField>

            <FormField
              id="profile-panVat"
              label="PAN / VAT Number"
              helperText="9-digit Nepal Inland Revenue Department number."
              error={errors.panVat?.message}
            >
              <input
                id="profile-panVat"
                type="text"
                inputMode="numeric"
                maxLength={9}
                placeholder="e.g. 601234567"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("panVat")}
              />
            </FormField>

            <FormField
              id="profile-registrationNumber"
              label="Company Registration Number"
              helperText="Office of the Company Registrar (OCR) number."
              error={errors.registrationNumber?.message}
            >
              <input
                id="profile-registrationNumber"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("registrationNumber")}
              />
            </FormField>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Address & Communication"
          description="Registered head office location and primary contact channels."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField
              id="profile-address"
              label="Street / Ward Address"
              error={errors.address?.message}
              className="md:col-span-2"
            >
              <input
                id="profile-address"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("address")}
              />
            </FormField>

            <FormField
              id="profile-city"
              label="Municipality / City"
              error={errors.city?.message}
            >
              <input
                id="profile-city"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("city")}
              />
            </FormField>

            <FormField
              id="profile-territory"
              label="District / Province"
              error={errors.territory?.message}
            >
              <input
                id="profile-territory"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("territory")}
              />
            </FormField>

            <FormField
              id="profile-country"
              label="Country"
              error={errors.country?.message}
            >
              <input
                id="profile-country"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("country")}
              />
            </FormField>

            <FormField
              id="profile-phone"
              label="Office Phone"
              error={errors.phone?.message}
            >
              <input
                id="profile-phone"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("phone")}
              />
            </FormField>

            <FormField
              id="profile-email"
              label="Official Email"
              error={errors.email?.message}
            >
              <input
                id="profile-email"
                type="email"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("email")}
              />
            </FormField>

            <FormField
              id="profile-website"
              label="Website"
              error={errors.website?.message}
            >
              <input
                id="profile-website"
                type="url"
                placeholder="https://company.com.np"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("website")}
              />
            </FormField>
          </div>
        </SettingsCard>

        <SettingsCard
          title="Authorized Contact Person"
          description="Primary representative for distributor onboarding and compliance."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <FormField
              id="profile-contact-name"
              label="Contact Name"
              error={errors.authorizedContactName?.message}
            >
              <input
                id="profile-contact-name"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("authorizedContactName")}
              />
            </FormField>

            <FormField
              id="profile-contact-phone"
              label="Contact Phone"
              error={errors.authorizedContactPhone?.message}
            >
              <input
                id="profile-contact-phone"
                type="text"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("authorizedContactPhone")}
              />
            </FormField>

            <FormField
              id="profile-contact-email"
              label="Contact Email"
              error={errors.authorizedContactEmail?.message}
            >
              <input
                id="profile-contact-email"
                type="email"
                disabled={!canEdit}
                className={settingsInputClass}
                {...register("authorizedContactEmail")}
              />
            </FormField>
          </div>
        </SettingsCard>
      </form>

      <UnsavedChangesBar
        visible={canEdit && isDirty}
        isSaving={isSaving}
        formId="profile-settings-form"
        onDiscard={() => reset()}
      />
    </SettingsLayout>
  );
}
