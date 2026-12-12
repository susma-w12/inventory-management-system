import { redirect } from "next/navigation";
import { CatalogClient } from "@/components/company-admin/catalog/CatalogClient";
import { requireAuth } from "@/lib/auth/session";
import { getCompanyCatalogData } from "@/lib/company-admin/catalog";
import { getCompanyUnits } from "@/lib/company-admin/units";

export default async function CatalogPage() {
  const user = await requireAuth(["COMPANY_ADMIN"]);

  if (!user.organizationId || user.organization?.type !== "COMPANY") {
    redirect("/pending-approval");
  }

  const [{ categories, products }, units] = await Promise.all([
    getCompanyCatalogData(user.organizationId),
    getCompanyUnits(user.organizationId),
  ]);

  return (
    <CatalogClient
      initialCategories={categories}
      initialProducts={products}
      initialUnits={units}
    />
  );
}
