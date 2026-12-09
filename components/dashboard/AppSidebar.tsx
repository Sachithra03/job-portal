"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  BriefcaseBusiness,
  FileText,
  UserRound,
  PlusCircle,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";

import { useAppSelector } from "@/store/hooks";
import { UserRole } from "@/types/auth";

import LogoutButton from "@/components/auth/LogoutButton";

// Sidebar navigation items
const companyItems = [
  {
    title: "Dashboard",
    url: "/company/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Manage Jobs",
    url: "/company/jobs",
    icon: BriefcaseBusiness,
  },
  {
    title: "Post a Job",
    url: "/company/jobs/new",
    icon: PlusCircle,
  },
  {
    title: "Applications",
    url: "/company/applications",
    icon: FileText,
  },
  {
    title: "Company Profile",
    url: "/company/profile",
    icon: UserRound,
  },
];

const candidateItems = [
  {
    title: "Dashboard",
    url: "/candidate/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Find Jobs",
    url: "/candidate/jobs",
    icon: BriefcaseBusiness,
  },
  {
    title: "My Applications",
    url: "/candidate/applications",
    icon: FileText,
  },
  {
    title: "My Profile",
    url: "/candidate/profile",
    icon: UserRound,
  },
];

interface AppSidebarProps {
  role: UserRole;
}

export default function AppSidebar({
  role,
}: AppSidebarProps) {
  const pathname = usePathname();

  const user = useAppSelector(
    (state) => state.auth.user
  );

  const items =
    role === "company" ? companyItems : candidateItems;

  return (
    <Sidebar collapsible="icon">

      {/* Sidebar Header */}
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BriefcaseBusiness className="size-5" />
          </div>

          <span className="text-lg font-bold group-data-[collapsible=icon]:hidden">
            Job Portal
          </span>
        </div>
      </SidebarHeader>

      {/* Sidebar Navigation */}
      <SidebarContent>
        <SidebarGroup>

          <SidebarGroupLabel>
            {role === "company"
              ? "Company Menu"
              : "Candidate Menu"}
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>

              {items.map((item) => {
                const Icon = item.icon;

                const isActive =
                  pathname === item.url ||
                  pathname.startsWith(item.url + "/");

                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton
                      render={<Link href={item.url} />}
                      isActive={isActive}
                      tooltip={item.title}
                    >
                      <Icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}

            </SidebarMenu>
          </SidebarGroupContent>

        </SidebarGroup>
      </SidebarContent>

      {/* Sidebar Footer */}
      <SidebarFooter>
        <div className="space-y-3 p-2">

          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-medium">
              {user?.name ?? "Loading user..."}
            </p>

            <p className="text-xs text-muted-foreground capitalize">
              {user?.role ?? role}
            </p>
          </div>

          <LogoutButton />

        </div>
      </SidebarFooter>

      <SidebarRail />

    </Sidebar>
  );
}
