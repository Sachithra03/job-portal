"use client";

import { useEffect, useState } from "react";

import {
  AlertCircle,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  MapPin,
  RefreshCw,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  fetchMyApplications,
} from "@/features/applications/applicationSlice";
import {
  downloadApplicationCV,
} from "@/services/applications.service";
import {
  useAppDispatch,
  useAppSelector,
} from "@/store/hooks";

import type {
  ApplicationStatus,
} from "@/types/application";

const PAGE_SIZE = 10;

type StatusFilter = "all" | ApplicationStatus;

const statusOptions: {
  value: StatusFilter;
  label: string;
}[] = [
  { value: "all", label: "All Applications" },
  { value: "pending", label: "Pending" },
  { value: "reviewed", label: "Reviewed" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "rejected", label: "Rejected" },
];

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

const statusLabels: Record<ApplicationStatus, string> = {
  pending: "Pending",
  reviewed: "Reviewed",
  shortlisted: "Shortlisted",
  rejected: "Rejected",
};

function isApplicationStatus(value: string): value is ApplicationStatus {
  return (
    value === "pending" ||
    value === "reviewed" ||
    value === "shortlisted" ||
    value === "rejected"
  );
}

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

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "Unknown size";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatJobType(jobType: string): string {
  return jobType
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function CandidateApplicationsPage() {
  const dispatch = useAppDispatch();
  const {
    myApplications,
    myApplicationsFetchStatus,
    myApplicationsFetchError,
    myApplicationsPagination,
    myApplicationsStatistics,
  } = useAppSelector((state) => state.applications);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [downloadingApplicationId, setDownloadingApplicationId] =
    useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    // Cancel the previous request when the filter or page changes.
    const request = dispatch(
      fetchMyApplications({
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        page,
        limit: PAGE_SIZE,
      })
    );

    return () => {
      request.abort();
    };
  }, [dispatch, page, refreshKey, statusFilter]);

  const isLoading =
    myApplicationsFetchStatus === "idle" ||
    myApplicationsFetchStatus === "loading";

  const pagination = myApplicationsPagination;
  const currentPage = pagination?.page ?? page;
  const totalPages = pagination?.totalPages ?? 0;
  // These counts come from the server, so they are not limited to one page.
  const statistics = myApplicationsStatistics ?? {
    total: 0,
    pending: 0,
    reviewed: 0,
    shortlisted: 0,
    rejected: 0,
  };

  function handleStatusFilterChange(value: string | null) {
    if (
      value === "all" ||
      (value !== null && isApplicationStatus(value))
    ) {
      // A new filter starts from the first page of results.
      setStatusFilter(value);
      setPage(1);
      setDownloadError(null);
    }
  }

  function handleRefresh() {
    setDownloadError(null);
    setRefreshKey((previous) => previous + 1);
  }

  async function handleDownloadCV(
    applicationId: string,
    fileName: string
  ) {
    setDownloadingApplicationId(applicationId);
    setDownloadError(null);

    try {
      // The API checks access using the application ID; no file ID is exposed here.
      const blob = await downloadApplicationCV(applicationId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download = fileName || "CV.pdf";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error: unknown) {
      setDownloadError(
        error instanceof Error
          ? error.message
          : "Unable to download the CV. Please try again."
      );
    } finally {
      setDownloadingApplicationId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track the applications you have submitted and their progress.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={isLoading}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {[
          { label: "Total Applications", value: statistics.total },
          { label: "Pending", value: statistics.pending },
          { label: "Reviewed", value: statistics.reviewed },
          { label: "Shortlisted", value: statistics.shortlisted },
          { label: "Rejected", value: statistics.rejected },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardDescription>{stat.label}</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <p className="text-2xl font-bold">{stat.value}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Application History</CardTitle>
            <CardDescription>
              {pagination
                ? `${pagination.total} application(s) in this view`
                : "Review your submitted applications."}
            </CardDescription>
          </div>

          <Select
            value={statusFilter}
            onValueChange={handleStatusFilterChange}
          >
            <SelectTrigger
              className="w-full sm:w-[210px]"
              aria-label="Filter applications by status"
            >
              <SelectValue placeholder="Filter applications" />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>

        <CardContent className="space-y-4">
          {downloadError && (
            <p className="rounded-lg border border-red-200 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400" role="alert">
              {downloadError}
            </p>
          )}

          {isLoading && (
            <div className="space-y-4" role="status" aria-label="Loading applications">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-48 w-full" />
              ))}
            </div>
          )}

          {myApplicationsFetchStatus === "failed" && (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <AlertCircle className="h-10 w-10 text-destructive" />
              <div>
                <h3 className="font-semibold">Failed to load applications</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {myApplicationsFetchError || "Something went wrong."}
                </p>
              </div>
              <Button variant="outline" onClick={handleRefresh}>
                Try Again
              </Button>
            </div>
          )}

          {!isLoading &&
            myApplicationsFetchStatus === "succeeded" &&
            myApplications.length === 0 && (
              <div className="flex flex-col items-center gap-3 py-12 text-center">
                <BriefcaseBusiness className="h-10 w-10 text-muted-foreground" />
                <div>
                  <h3 className="font-semibold">
                    {statusFilter === "all" && statistics.total === 0
                      ? "No applications yet"
                      : "No matching applications"}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {statusFilter === "all" && statistics.total === 0
                      ? "Explore available jobs and submit your first application."
                      : "Try selecting another application status."}
                  </p>
                </div>
              </div>
            )}

          {!isLoading &&
            myApplicationsFetchStatus === "succeeded" &&
            myApplications.length > 0 && (
              <div className="space-y-4">
                {myApplications.map((application) => {
                  const job = application.job;
                  const companyName =
                    job?.company?.companyName ||
                    job?.company?.name ||
                    "Company unavailable";
                  const isDownloading =
                    downloadingApplicationId === application._id;

                  return (
                    <Card key={application._id} className="border shadow-none">
                      <CardContent className="space-y-5 p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 space-y-2">
                            <h2 className="truncate text-lg font-semibold">
                              {job?.title || "Job no longer available"}
                            </h2>
                            <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Building2 className="h-4 w-4" />
                                {companyName}
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {job?.location || "Location unavailable"}
                              </span>
                              {job?.jobType && (
                                <span className="flex items-center gap-1">
                                  <BriefcaseBusiness className="h-4 w-4" />
                                  {formatJobType(job.jobType)}
                                </span>
                              )}
                            </div>
                          </div>

                          <Badge
                            variant="outline"
                            className={statusStyles[application.status]}
                          >
                            {statusLabels[application.status]}
                          </Badge>
                        </div>

                        <div className="grid gap-4 border-y py-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                          <div className="flex items-start gap-2">
                            <CalendarDays className="mt-0.5 h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Applied date
                              </p>
                              <p className="font-medium">
                                {formatDate(application.createdAt)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <FileText className="mt-0.5 h-4 w-4 text-muted-foreground" />
                            <div className="min-w-0">
                              <p className="text-xs text-muted-foreground">
                                CV file
                              </p>
                              <p className="truncate font-medium">
                                {application.cvFileName || "CV unavailable"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {application.cvMimeType || "Unknown type"} · {formatFileSize(application.cvSize)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-start sm:justify-end">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                void handleDownloadCV(
                                  application._id,
                                  application.cvFileName
                                )
                              }
                              disabled={isDownloading}
                            >
                              <Download className="mr-2 h-4 w-4" />
                              {isDownloading ? "Downloading..." : "Download CV"}
                            </Button>
                          </div>
                        </div>

                        {application.coverLetter && (
                          <div>
                            <p className="text-xs font-medium text-muted-foreground">
                              Cover letter
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                              {application.coverLetter}
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

          {!isLoading &&
            myApplicationsFetchStatus === "succeeded" &&
            pagination &&
            pagination.total > 0 && (
              // Pagination uses the values returned by the backend.
              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  Page {currentPage} of {Math.max(totalPages, 1)} · {pagination.total} total
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(currentPage - 1)}
                    disabled={!pagination.hasPreviousPage || isLoading}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(currentPage + 1)}
                    disabled={!pagination.hasNextPage || isLoading}
                  >
                    Next
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
