import type { ReactNode } from "react";

import DashboardShell from "@/components/dashboard/DashboardShell";

export default function CandidateLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <DashboardShell role="candidate">
      {children}
    </DashboardShell>
  );
}
