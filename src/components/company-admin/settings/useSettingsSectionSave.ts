"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { SettingsToastMessage } from "@/components/company-admin/settings/SettingsLayout";
import type { CompanySettingsPayload } from "@/lib/company-admin/settings";
import type { SettingsSectionKey } from "@/lib/validations/settings";

export function useSettingsSectionSave(
  section: SettingsSectionKey,
  isDirty: boolean
) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<SettingsToastMessage | null>(null);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const saveSection = useCallback(
    async <T,>(
      values: T,
      onSuccess?: (updated: CompanySettingsPayload, changedFields: string[]) => void
    ) => {
      setIsSaving(true);
      setToast(null);
      try {
        const res = await fetch("/api/company-admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ section, data: values }),
        });

        const json = (await res.json()) as {
          data?: CompanySettingsPayload;
          changedFields?: string[];
          error?: string;
        };

        if (!res.ok || !json.data) {
          setToast({
            type: "error",
            message: json.error ?? "Failed to save settings.",
          });
          return false;
        }

        onSuccess?.(json.data, json.changedFields ?? []);
        setToast({
          type: "success",
          message:
            (json.changedFields?.length ?? 0) > 0
              ? "Settings saved and audit log recorded."
              : "No changes detected.",
        });
        router.refresh();
        return true;
      } catch {
        setToast({
          type: "error",
          message: "Network error while saving settings.",
        });
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [router, section]
  );

  return {
    isSaving,
    toast,
    setToast,
    dismissToast: () => setToast(null),
    saveSection,
  };
}
