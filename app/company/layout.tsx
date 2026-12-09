import type { ReactNode } from "react";

import DashboardShell from "@/components/dashboard/DashboardShell";

export default function CompanyLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <DashboardShell role="company">
      {children}
    </DashboardShell>
  );
}
