import { prisma } from "@/lib/prisma";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export function getApplicationsBucket(): string {
  return process.env.SUPABASE_APPLICATIONS_BUCKET || "company-applications";
}

export async function isStoragePathReferencedByApplication(
  storagePath: string
): Promise<boolean> {
  const payload = JSON.stringify([{ storagePath }]);
  const rows = await prisma.$queryRaw<Array<{ referenced: boolean }>>`
    SELECT EXISTS (
      SELECT 1
      FROM "OrganizationApplication"
      WHERE "documentsJson" -> 'documents' @> ${payload}::jsonb
    ) AS "referenced";
  `;
  return Boolean(rows[0]?.referenced);
}

export async function getAllReferencedApplicationStoragePaths(): Promise<
  Set<string>
> {
  const applications = await prisma.organizationApplication.findMany({
    select: { documentsJson: true },
  });

  const paths = new Set<string>();
  for (const app of applications) {
    const json = app.documentsJson as {
      documents?: Array<{ storagePath?: unknown }>;
    } | null;

    if (!json || !Array.isArray(json.documents)) continue;
    for (const doc of json.documents) {
      if (typeof doc?.storagePath === "string" && doc.storagePath.trim()) {
        paths.add(doc.storagePath.trim());
      }
    }
  }

  return paths;
}

export async function verifyStorageObjectExists(
  bucket: string,
  storagePath: string
): Promise<{ exists: boolean; sizeBytes?: number }> {
  const lastSlash = storagePath.lastIndexOf("/");
  if (lastSlash === -1) {
    return { exists: false };
  }

  const folder = storagePath.slice(0, lastSlash);
  const fileName = storagePath.slice(lastSlash + 1);
  if (!folder || !fileName) {
    return { exists: false };
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const { data, error } = await supabaseAdmin.storage.from(bucket).list(folder, {
    limit: 50,
    search: fileName,
  });

  if (error || !data) {
    return { exists: false };
  }

  const match = data.find((item) => item.name === fileName);
  if (!match) {
    return { exists: false };
  }

  const sizeValue =
    typeof (match.metadata as { size?: unknown } | null)?.size === "number"
      ? ((match.metadata as { size: number }).size)
      : undefined;

  return { exists: true, sizeBytes: sizeValue };
}
