import {
  SettingsLayout,
  SettingsSkeleton,
} from "@/components/company-admin/settings/SettingsLayout";

export default function CompanySettingsLoading() {
  return (
    <SettingsLayout canEdit>
      <SettingsSkeleton />
    </SettingsLayout>
  );
}
