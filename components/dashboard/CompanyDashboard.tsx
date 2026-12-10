"use client";

import { useEffect, useState } from "react";

import Link from "next/link";
import { isAxiosError } from "axios";

import {
  BriefcaseBusiness,
  CircleCheck,
  Users,
  Clock,
  Plus,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import StatsCard from "@/components/dashboard/StatsCard";

import {
  getCompanyDashboardData,
} from "@/services/dashboard.service";

import type {
  CompanyDashboardData,
  ApplicationStatus,
} from "@/types/dashboard";

interface CompanyDashboardProps {
  companyName?: string;
}

type DashboardState =
  | { status: "loading" }
  | {
      status: "success";
      data: CompanyDashboardData;
    }
  | {
      status: "error";
      message: string;
    };

const statusStyles: Record<ApplicationStatus, string> = {
  pending:
    "border-amber-200 bg-amber-500/10 text-amber-700 dark:text-amber-400",

  reviewed:
    "border-blue-200 bg-blue-500/10 text-blue-700 dark:text-blue-400",

  shortlisted:
    "border-green-200 bg-green-500/10 text-green-700 dark:text-green-400",

  rejected:
    "border-red-200 bg-red-500/10 text-red-700 dark:text-red-400",
};

export default function CompanyDashboard({
  companyName,
}: CompanyDashboardProps) {

  const [state, setState] = useState<DashboardState>({
    status: "loading",
  });

  const [refreshKey, setRefreshKey] = useState(0);

  // Load dashboard data
  useEffect(() => {

    const controller = new AbortController();

    async function loadDashboard() {
      try {
        const data = await getCompanyDashboardData(
          controller.signal
        );

        if (!controller.signal.aborted) {
          setState({
            status: "success",
            data,
          });
        }

      } catch (error) {

        if (controller.signal.aborted) {
          return;
        }

        const message = isAxiosError(error)
          ? error.response?.data?.message ||
            "Unable to load dashboard data"
          : "Something went wrong";

        setState({
          status: "error",
          message,
        });
      }
    }

    void loadDashboard();

    return () => {
      controller.abort();
    };

  }, [refreshKey]);

  // Reload dashboard
  function handleRefresh() {
    setState({ status: "loading" });
    setRefreshKey((previous) => previous + 1);
  }

  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Company Dashboard
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            {companyName
              ? `Welcome back, ${companyName}`
              : "Welcome back. Manage your recruitment activities."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">

          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={state.status === "loading"}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>

          <Link
            href="/company/jobs/new"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Post a Job
          </Link>

        </div>
      </div>

      {/* Loading State */}
      {state.status === "loading" && (
        <div
          role="status"
          aria-label="Loading dashboard"
          className="space-y-6"
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton
                key={index}
                className="h-32 rounded-xl"
              />
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-80 rounded-xl" />
            <Skeleton className="h-80 rounded-xl" />
          </div>
        </div>
      )}

      {/* Error State */}
      {state.status === "error" && (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">

            <AlertCircle className="h-10 w-10 text-destructive" />

            <div>
              <h2 className="font-semibold">
                Failed to load dashboard
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                {state.message}
              </p>
            </div>

            <Button
              variant="outline"
              onClick={handleRefresh}
            >
              Try Again
            </Button>

          </CardContent>
        </Card>
      )}

      {/* Dashboard Data */}
      {state.status === "success" && (
        <>

          {/* Statistics Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <StatsCard
              title="Total Jobs"
              value={state.data.stats.totalJobs}
              description="Active and closed jobs"
              icon={BriefcaseBusiness}
            />

            <StatsCard
              title="Active Jobs"
              value={state.data.stats.activeJobs}
              description="Currently accepting applications"
              icon={CircleCheck}
            />

            <StatsCard
              title="Total Applications"
              value={state.data.stats.totalApplications}
              description="All received applications"
              icon={Users}
            />

            <StatsCard
              title="Pending Review"
              value={state.data.stats.pendingApplications}
              description="Applications awaiting review"
              icon={Clock}
            />

          </div>

          {/* Recent Activity */}
          <div className="grid gap-4 xl:grid-cols-2">

            {/* Recent Jobs */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">

                  <div>
                    <CardTitle>
                      Recent Jobs
                    </CardTitle>

                    <CardDescription className="mt-1">
                      Your latest job postings
                    </CardDescription>
                  </div>

                  <Link
                    href="/company/jobs"
                    className="shrink-0 text-sm font-medium text-primary hover:underline"
                  >
                    View all
                  </Link>

                </div>
              </CardHeader>

              <CardContent>

                {state.data.recentJobs.length === 0 ? (

                  <div className="flex flex-col items-center gap-2 py-10 text-center">

                    <BriefcaseBusiness className="h-8 w-8 text-muted-foreground" />

                    <p className="text-sm text-muted-foreground">
                      No jobs posted yet.
                    </p>

                  </div>

                ) : (

                  <div className="divide-y">

                    {state.data.recentJobs.map((job) => (
                      <div
                        key={job._id}
                        className="flex items-center gap-3 py-3"
                      >

                        <div className="rounded-lg bg-muted p-2.5">
                          <BriefcaseBusiness className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">

                          <p className="truncate text-sm font-medium">
                            {job.title}
                          </p>

                          <p className="truncate text-xs text-muted-foreground">
                            {job.location} · {job.jobType}
                          </p>

                        </div>

                        <Badge
                          variant="outline"
                          className={
                            job.status === "active"
                              ? "bg-green-500/10 text-green-700 dark:text-green-400"
                              : "bg-muted text-muted-foreground"
                          }
                        >
                          <span className="capitalize">
                            {job.status}
                          </span>
                        </Badge>

                      </div>
                    ))}

                  </div>

                )}

              </CardContent>
            </Card>

            {/* Recent Applications */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">

                  <div>
                    <CardTitle>
                      Recent Applications
                    </CardTitle>

                    <CardDescription className="mt-1">
                      Latest candidates who applied
                    </CardDescription>
                  </div>

                  <Link
                    href="/company/applications"
                    className="shrink-0 text-sm font-medium text-primary hover:underline"
                  >
                    View all
                  </Link>

                </div>
              </CardHeader>

              <CardContent>

                {state.data.recentApplications.length === 0 ? (

                  <div className="flex flex-col items-center gap-2 py-10 text-center">

                    <Users className="h-8 w-8 text-muted-foreground" />

                    <p className="text-sm text-muted-foreground">
                      No applications received yet.
                    </p>

                  </div>

                ) : (

                  <div className="divide-y">

                    {state.data.recentApplications.map((application) => (
                      <div
                        key={application._id}
                        className="flex items-center gap-3 py-3"
                      >

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted">
                          <Users className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">

                          <p className="truncate text-sm font-medium">
                            {application.candidate?.name ||
                              "Unknown Candidate"}
                          </p>

                          <p className="truncate text-xs text-muted-foreground">
                            {application.job?.title ||
                              "Unavailable Job"}
                          </p>

                        </div>

                        <Badge
                          variant="outline"
                          className={
                            statusStyles[application.status]
                          }
                        >
                          <span className="capitalize">
                            {application.status}
                          </span>
                        </Badge>

                      </div>
                    ))}

                  </div>

                )}

              </CardContent>
            </Card>

          </div>

        </>
      )}

    </div>
  );
}
