"use client";

import * as React from "react";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { useMutation, useQuery } from "convex/react";
import { authClient } from "@/lib/auth-client";
import { convexApi } from "@/lib/convex-api";
import { convex } from "@/lib/convex-client";
import type { Plan, SubscriptionStatus } from "@/lib/domain-types";

export interface AuthUser {
  id: string | null;
  authUserId: string;
  email: string;
  name: string;
  plan: Plan;
  subscriptionStatus: SubscriptionStatus;
  subscriptionId?: string;
  customerId?: string;
  imagesProcessed: number;
  createdAt: number;
  updatedAt: number;
  usage: {
    used: number;
    limit: number;
    remaining: number;
  };
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType | null>(null);

function getErrorMessage(result: unknown, fallback: string): string {
  if (
    result &&
    typeof result === "object" &&
    "error" in result &&
    result.error &&
    typeof result.error === "object" &&
    "message" in result.error &&
    typeof result.error.message === "string"
  ) {
    return result.error.message;
  }
  return fallback;
}

function hasResultError(
  result: unknown
): result is { error: { message?: string } } {
  if (!result || typeof result !== "object") return false;
  if (!("error" in result)) return false;
  return Boolean((result as { error?: unknown }).error);
}

function AuthStateProvider({ children }: { children: React.ReactNode }) {
  const session = authClient.useSession();
  const profile = useQuery(convexApi.auth.currentUser, {});
  const ensureCurrentUser = useMutation(convexApi.auth.ensureCurrentUser);

  React.useEffect(() => {
    if (session.data?.session) {
      ensureCurrentUser({})
        .then(() => void 0)
        .catch(() => void 0);
    }
  }, [session.data?.session, ensureCurrentUser]);

  const login = async (email: string, password: string) => {
    try {
      const result = await authClient.signIn.email({
        email,
        password,
        rememberMe: true,
      });
      if (hasResultError(result)) {
        return { error: getErrorMessage(result, "Login failed") };
      }
      await ensureCurrentUser({});
      return {};
    } catch {
      return { error: "Network error. Please try again." };
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const result = await authClient.signUp.email({
        name,
        email,
        password,
      });
      if (hasResultError(result)) {
        return { error: getErrorMessage(result, "Registration failed") };
      }
      await ensureCurrentUser({});
      return {};
    } catch {
      return { error: "Network error. Please try again." };
    }
  };

  const logout = async () => {
    await authClient.signOut();
  };

  const refreshUser = React.useCallback(async () => {
    await authClient.getSession();
    if (session.data?.session) {
      await ensureCurrentUser({});
    }
  }, [ensureCurrentUser, session.data?.session]);

  const isLoading = session.isPending || profile === undefined;
  const user = profile ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <ConvexBetterAuthProvider client={convex} authClient={authClient}>
      <AuthStateProvider>{children}</AuthStateProvider>
    </ConvexBetterAuthProvider>
  );
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
