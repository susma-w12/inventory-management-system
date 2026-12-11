export function buildOrganizationLogoUrl(
  logoStoragePath: string | null | undefined
): string | null {
  if (!logoStoragePath) return null;
  return `/api/organization/logo?v=${encodeURIComponent(logoStoragePath)}`;
}
