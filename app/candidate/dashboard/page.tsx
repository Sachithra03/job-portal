"use client";

import { useEffect } from "react";
import Link from "next/link";

import {
  BriefcaseBusiness,
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
  Search,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Button, buttonVariants } from "@/components/ui/button";

import {
  useAppDispatch,
  useAppSelector,
} from "@/store/hooks";

import {
  fetchMyApplications,
} from "@/features/applications/applicationSlice";

import type {
  ApplicationStatus,
} from "@/types/application";

// Status Badge Styles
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

// Format Date
function formatDate(dateString: string): string {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Candidate Dashboard
export default function CandidateDashboard() {

  const dispatch = useAppDispatch();

  // Redux State
  const {
    myApplications,
    myApplicationsFetchStatus,
    myApplicationsFetchError,
    myApplicationsStatistics,
  } = useAppSelector(
    (state) => state.applications
  );

  // Fetch Candidate Applications
  useEffect(() => {

    const request = dispatch(
      fetchMyApplications({
        page: 1,
        limit: 5,
      })
    );

    // Stop the request if the dashboard is left before it finishes.
    return () => {
      request.abort();
    };

  }, [dispatch]);

  // Loading State
  const isLoading =
    myApplicationsFetchStatus === "idle" ||
    myApplicationsFetchStatus === "loading";

  // Statistics are returned by the API, including counts beyond the recent list.
  const statistics = myApplicationsStatistics;

  // Dashboard Statistic Cards
  const stats = [
    {
      title: "Total Applications",
      value: statistics?.total ?? 0,
      icon: BriefcaseBusiness,
      description: "All submitted applications",
    },
    {
      title: "Pending",
      value: statistics?.pending ?? 0,
      icon: Clock,
      description: "Waiting for review",
    },
    {
      title: "Reviewed",
      value: statistics?.reviewed ?? 0,
      icon: Eye,
      description: "Applications reviewed",
    },
    {
      title: "Shortlisted",
      value: statistics?.shortlisted ?? 0,
      icon: CheckCircle2,
      description: "Applications shortlisted",
    },
    {
      title: "Rejected",
      value: statistics?.rejected ?? 0,
      icon: XCircle,
      description: "Applications rejected",
    },
  ];

  return (
    <div className="space-y-6">

      {/* Dashboard Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Candidate Dashboard
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Track your job applications and application progress.
          </p>
        </div>

        <Link
          href="/candidate/jobs"
          className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Search className="h-4 w-4" />
          Find Jobs
        </Link>

      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

        {stats.map((stat) => {

          const Icon = stat.icon;

          return (
            <Card key={stat.title}>

              <CardHeader className="flex flex-row items-center justify-between pb-2">

                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>

                <Icon className="h-4 w-4 text-muted-foreground" />

              </CardHeader>

              <CardContent>

                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">
                    {stat.value}
                  </div>
                )}

                <p className="mt-1 text-xs text-muted-foreground">
                  {stat.description}
                </p>

              </CardContent>

            </Card>
          );
        })}

      </div>

      {/* Recent Applications */}
      <Card>

        <CardHeader>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <CardTitle>
                Recent Applications
              </CardTitle>

              <CardDescription>
                Your latest submitted job applications.
              </CardDescription>
            </div>

            <Link
              href="/candidate/applications"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
              })}
            >
              View All
            </Link>

          </div>

        </CardHeader>

        <CardContent>

          {/* Loading */}
          {isLoading && (

            <div className="space-y-4">

              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton
                  key={index}
                  className="h-20 w-full"
                />
              ))}

            </div>

          )}

          {/* Error */}
          {myApplicationsFetchStatus === "failed" && (

            <div className="flex flex-col items-center gap-3 py-10 text-center">

              <AlertCircle className="h-10 w-10 text-destructive" />

              <div>
                <h3 className="font-semibold">
                  Failed to load applications
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  {myApplicationsFetchError ||
                    "Something went wrong."}
                </p>
              </div>

              <Button
                variant="outline"
                onClick={() =>
                  void dispatch(
                    fetchMyApplications({
                      page: 1,
                      limit: 5,
                    })
                  )
                }
              >
                Try Again
              </Button>

            </div>

          )}

          {/* Empty State */}
          {!isLoading &&
            myApplicationsFetchStatus === "succeeded" &&
            myApplications.length === 0 && (

              <div className="flex flex-col items-center gap-3 py-10 text-center">

                <BriefcaseBusiness className="h-10 w-10 text-muted-foreground" />

                <div>
                  <h3 className="font-semibold">
                    No applications yet
                  </h3>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Start exploring jobs and submit your first application.
                  </p>
                </div>

               <Link
    href="/candidate/jobs"
    className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
>
    Explore Jobs
</Link>

              </div>

            )}

          {/* Applications List */}
          {!isLoading &&
            myApplicationsFetchStatus === "succeeded" &&
            myApplications.length > 0 && (

              <div className="divide-y">

                {myApplications.map((application) => {

                  const job = application.job;

                  const companyName =
                    job?.company?.companyName ||
                    job?.company?.name ||
                    "Company unavailable";

                  return (
                    <div
                      key={application._id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >

                      {/* Job Details */}
                      <div className="min-w-0 space-y-1">

                        <h3 className="truncate font-semibold">
                          {job?.title ||
                            "Job no longer available"}
                        </h3>

                        <p className="text-sm text-muted-foreground">
                          {companyName}
                        </p>

                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">

                          <span>
                            {job?.location ||
                              "Location unavailable"}
                          </span>

                          {job?.jobType && (
                            <>
                              <span>•</span>

                              <span className="capitalize">
                                {job.jobType.replace(
                                  "-",
                                  " "
                                )}
                              </span>
                            </>
                          )}

                        </div>

                        <p className="text-xs text-muted-foreground">
                          Applied on {formatDate(
                            application.createdAt
                          )}
                        </p>

                      </div>

                      {/* Application Status */}
                      <div className="flex shrink-0 items-center">

                        <Badge
                          variant="outline"
                          className={statusStyles[
                            application.status
                          ]}
                        >
                          <span className="capitalize">
                            {application.status}
                          </span>
                        </Badge>

                      </div>

                    </div>
                  );
                })}

              </div>

            )}

        </CardContent>

      </Card>

    </div>
  );
}
