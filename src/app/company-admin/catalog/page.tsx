import { redirect } from "next/navigation";
import { CatalogClient } from "@/components/company-admin/catalog/CatalogClient";
import { requireAuth } from "@/lib/auth/session";
import { getCompanyCatalogData } from "@/lib/company-admin/catalog";

export default async function CatalogPage() {
  const user = await requireAuth(["COMPANY_ADMIN"]);

  if (!user.organizationId || user.organization?.type !== "COMPANY") {
    redirect("/pending-approval");
  }

  const { categories, products } = await getCompanyCatalogData(
    user.organizationId
  );

  return (
    <CatalogClient
      initialCategories={categories}
      initialProducts={products}
    />
  );
}
