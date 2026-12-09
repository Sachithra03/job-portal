import type { ReactNode } from "react";

import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";

import AppSidebar from "@/components/dashboard/AppSidebar";
import type { UserRole } from "@/types/auth";

interface DashboardShellProps {
  children: ReactNode;
  role: UserRole;
}

export default function DashboardShell({
  children,
  role,
}: DashboardShellProps) {
  return (
    <SidebarProvider defaultOpen={true}>

      <AppSidebar role={role} />

      <SidebarInset>

        {/* Dashboard Header */}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">

          <SidebarTrigger />

          <div className="font-semibold">
            Job Portal
          </div>

        </header>

        {/* Dashboard Content */}
        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>

      </SidebarInset>

    </SidebarProvider>
  );
}
