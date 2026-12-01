"use client";

import React, { createContext, useContext } from "react";
import type { AuthUserProfile } from "@/lib/auth/session";

const AuthUserContext = createContext<AuthUserProfile | null>(null);

export function AuthUserProvider({
  user,
  children,
}: {
  user: AuthUserProfile;
  children: React.ReactNode;
}) {
  return (
    <AuthUserContext.Provider value={user}>{children}</AuthUserContext.Provider>
  );
}

export function useAuthUser(): AuthUserProfile | null {
  return useContext(AuthUserContext);
}
