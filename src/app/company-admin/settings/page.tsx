import { redirect } from "next/navigation";

export default function CompanySettingsIndexPage() {
  redirect("/company-admin/settings/profile");
}
