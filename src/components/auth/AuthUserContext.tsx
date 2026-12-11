"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { AuthUserProfile } from "@/lib/auth/session";

const AuthUserContext = createContext<AuthUserProfile | null>(null);
const AuthUserActionsContext = createContext<{
  updateOrganizationLogo: (logoUrl: string | null) => void;
}>({
  updateOrganizationLogo: () => {},
});

export function AuthUserProvider({
  user,
  children,
}: {
  user: AuthUserProfile;
  children: React.ReactNode;
}) {
  const serverLogoUrl = user.organization?.logoUrl ?? null;
  const [logoOverride, setLogoOverride] = useState<{
    forServerUrl: string | null;
    url: string | null;
  } | null>(null);

  const updateOrganizationLogo = useCallback(
    (logoUrl: string | null) => {
      setLogoOverride({
        forServerUrl: serverLogoUrl,
        url: logoUrl,
      });
    },
    [serverLogoUrl]
  );

  const effectiveUser = useMemo<AuthUserProfile>(() => {
    if (!user.organization) return user;
    const effectiveLogoUrl =
      logoOverride && logoOverride.forServerUrl === serverLogoUrl
        ? logoOverride.url
        : serverLogoUrl;

    if (effectiveLogoUrl === user.organization.logoUrl) {
      return user;
    }

    return {
      ...user,
      organization: {
        ...user.organization,
        logoUrl: effectiveLogoUrl,
      },
    };
  }, [logoOverride, serverLogoUrl, user]);

  const actions = useMemo(
    () => ({ updateOrganizationLogo }),
    [updateOrganizationLogo]
  );

  return (
    <AuthUserActionsContext.Provider value={actions}>
      <AuthUserContext.Provider value={effectiveUser}>
        {children}
      </AuthUserContext.Provider>
    </AuthUserActionsContext.Provider>
  );
}

export function useAuthUser(): AuthUserProfile | null {
  return useContext(AuthUserContext);
}

export function useAuthUserActions() {
  return useContext(AuthUserActionsContext);
}
