"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAdminAuth } from "../lib/auth";
import type { AdminPermission } from "../lib/api";

export function RequireAdmin({
  permission,
  children,
}: {
  permission?: AdminPermission;
  children: ReactNode;
}) {
  const { admin, loading, hasPermission } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !admin) router.replace("/");
  }, [admin, loading, router]);

  if (loading || !admin) return null;
  if (permission && !hasPermission(permission)) {
    return <p className="hb-empty">Your role cannot access this section.</p>;
  }
  return <>{children}</>;
}
