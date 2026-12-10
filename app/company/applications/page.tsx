"use client";

import { useEffect, useState } from "react";

import {
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Download,
    RefreshCw,
    Users,
    Search,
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
import { Input } from "@/components/ui/input";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    fetchCompanyApplicants,
    updateApplicationStatus,
} from "@/features/applications/applicationSlice";

import {
    useAppDispatch,
    useAppSelector,
} from "@/store/hooks";

import type {
    ApplicationStatus,
} from "@/types/application";

// Constants
const PAGE_SIZE = 10;

type StatusFilter = "all" | ApplicationStatus;

// Application Status Options
const applicationStatuses: {
    value: ApplicationStatus;
    label: string;
}[] = [
        { value: "pending", label: "Pending" },
        { value: "reviewed", label: "Reviewed" },
        { value: "shortlisted", label: "Shortlisted" },
        { value: "rejected", label: "Rejected" },
    ];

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

// Validate Application Status
function isApplicationStatus(
    value: string
): value is ApplicationStatus {
    return (
        value === "pending" ||
        value === "reviewed" ||
        value === "shortlisted" ||
        value === "rejected"
    );
}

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

// Company Applicants Page
export default function CompanyApplicationsPage() {

    const dispatch = useAppDispatch();

    // Redux State
    const {
        applications,
        fetchStatus,
        fetchError,
        updateError,
        updatingApplicationId,
        pagination,
    } = useAppSelector((state) => state.applications);

    // Local UI State
    const [statusFilter, setStatusFilter] =
        useState<StatusFilter>("all");

    const [page, setPage] = useState(1);

    const [refreshKey, setRefreshKey] = useState(0);

    const [successMessage, setSuccessMessage] =
        useState<string | null>(null);

    const [searchTerm, setSearchTerm] = useState("");

    // Fetch Company Applicants
    useEffect(() => {

        const request = dispatch(
            fetchCompanyApplicants({
                ...(statusFilter !== "all"
                    ? { status: statusFilter }
                    : {}),

                ...(searchTerm.trim()
                    ? { search: searchTerm.trim() }
                    : {}),

                page,
                limit: PAGE_SIZE,
            })
        );

        // Cancel previous request
        return () => {
            request.abort();
        };

    }, [
        dispatch,
        statusFilter,
        searchTerm,
        page,
        refreshKey,
    ]);

    // Handle Status Filter
    function handleStatusFilterChange(
        value: string | null
    ) {

        if (
            value === "all" ||
            (value !== null && isApplicationStatus(value))
        ) {
            setStatusFilter(value);
            setPage(1);
            setSuccessMessage(null);
        }
    }

    // Update Application Status
    async function handleApplicationStatusChange(
        applicationId: string,
        value: string | null
    ) {

        if (!value || !isApplicationStatus(value)) {
            return;
        }

        setSuccessMessage(null);

        const result = await dispatch(
            updateApplicationStatus({
                applicationId,
                data: {
                    status: value,
                },
            })
        );

        if (updateApplicationStatus.fulfilled.match(result)) {
            setSuccessMessage(
                "Application status updated successfully."
            );
        }
    }

    // Refresh Applicants
    function handleRefresh() {
        setSuccessMessage(null);
        setRefreshKey((previous) => previous + 1);
    }

    // Loading State
    const isLoading =
        fetchStatus === "idle" ||
        fetchStatus === "loading";

    // Pagination
    const totalPages = pagination?.totalPages ?? 0;

    return (
        <div className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>
                    <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                        Manage Applications
                    </h1>

                    <p className="mt-1 text-sm text-muted-foreground">
                        Review candidates and manage their job applications.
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

            {/* Status Filter */}
            <Card>
                    <CardContent className="pt-6">

                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                            <div>
                                <p className="text-sm font-medium">
                                    Filter Applications
                                </p>

                                <p className="text-xs text-muted-foreground">
                                    Search candidates and filter by application status.
                                </p>
                            </div>

                            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">

                                {/* Search Input */}
                                <div className="relative w-full sm:w-[280px]">

                                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                                    <Input
                                        type="search"
                                        placeholder="Search candidate or job..."
                                        value={searchTerm}
                                        onChange={(event) => {
                                            setSearchTerm(event.target.value);
                                            setPage(1);
                                            setSuccessMessage(null);
                                        }}
                                        className="pl-9"
                                        aria-label="Search applications"
                                    />

                                </div>

                                {/* Status Filter */}
                                <Select
                                    value={statusFilter}
                                    onValueChange={handleStatusFilterChange}
                                >

                                    <SelectTrigger className="w-full sm:w-[190px]">
                                        <SelectValue placeholder="Filter by status" />
                                    </SelectTrigger>

                                    <SelectContent>

                                        <SelectItem value="all">
                                            All Status
                                        </SelectItem>

                                        {applicationStatuses.map((status) => (
                                            <SelectItem
                                                key={status.value}
                                                value={status.value}
                                            >
                                                {status.label}
                                            </SelectItem>
                                        ))}

                                    </SelectContent>

                                </Select>

                            </div>

                        </div>

                    </CardContent>

            </Card>

            {/* Applicants Table */}
            <Card>

                <CardHeader>

                    <CardTitle>
                        Job Applicants
                    </CardTitle>

                    <CardDescription>
                        {pagination
                            ? `${pagination.total} application(s) found`
                            : "View and manage candidates who applied for your jobs."}
                    </CardDescription>

                </CardHeader>

                <CardContent>

                    {/* Loading State */}
                    {isLoading && (

                        <div
                            className="space-y-3"
                            role="status"
                            aria-label="Loading applications"
                        >

                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-14 w-full"
                                />
                            ))}

                        </div>

                    )}

                    {/* Error State */}
                    {fetchStatus === "failed" && (

                        <div className="flex flex-col items-center gap-3 py-12 text-center">

                            <AlertCircle className="h-10 w-10 text-destructive" />

                            <div>
                                <h3 className="font-semibold">
                                    Failed to load applications
                                </h3>

                                <p className="mt-1 text-sm text-muted-foreground">
                                    {fetchError || "Something went wrong."}
                                </p>
                            </div>

                            <Button
                                variant="outline"
                                onClick={handleRefresh}
                            >
                                Try Again
                            </Button>

                        </div>

                    )}

                    {/* Empty State */}
                    {!isLoading &&
                        fetchStatus === "succeeded" &&
                        applications.length === 0 && (

                            <div className="flex flex-col items-center gap-3 py-12 text-center">

                                <Users className="h-10 w-10 text-muted-foreground" />

                                <div>
                                    <h3 className="font-semibold">
                                        No applications found
                                    </h3>

                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {statusFilter !== "all"
                                            ? "Try selecting another application status."
                                            : "You haven't received any applications yet."}
                                    </p>
                                </div>

                            </div>

                        )}

                    {/* Applications Data */}
                    {!isLoading &&
                        fetchStatus === "succeeded" &&
                        applications.length > 0 && (

                            <>

                                {/* Update Messages */}
                                {(successMessage || updateError) && (

                                    <div
                                        className={`mb-4 rounded-lg border p-3 text-sm ${updateError
                                            ? "border-destructive/30 bg-destructive/5 text-destructive"
                                            : "border-green-200 bg-green-500/10 text-green-700 dark:text-green-400"
                                            }`}
                                        role="status"
                                    >
                                        {updateError || successMessage}
                                    </div>

                                )}

                                {/* Table */}
                                <Table>

                                    <TableHeader>
                                        <TableRow>

                                            <TableHead>
                                                Candidate
                                            </TableHead>

                                            <TableHead>
                                                Applied Job
                                            </TableHead>

                                            <TableHead>
                                                Applied Date
                                            </TableHead>

                                            <TableHead>
                                                Status
                                            </TableHead>

                                            <TableHead>
                                                CV
                                            </TableHead>

                                        </TableRow>
                                    </TableHeader>

                                    <TableBody>

                                        {applications.map((application) => (

                                            <TableRow key={application._id}>

                                                {/* Candidate */}
                                                <TableCell>

                                                    <div className="min-w-[150px]">

                                                        <p className="font-medium">
                                                            {application.candidate?.name ||
                                                                "Unknown Candidate"}
                                                        </p>

                                                        <p className="text-xs text-muted-foreground">
                                                            {application.candidate?.email ||
                                                                "Email unavailable"}
                                                        </p>

                                                    </div>

                                                </TableCell>

                                                {/* Applied Job */}
                                                <TableCell>

                                                    <div className="min-w-[130px]">

                                                        <p className="font-medium">
                                                            {application.job?.title ||
                                                                "Unavailable Job"}
                                                        </p>

                                                        <p className="text-xs text-muted-foreground">
                                                            {application.job?.location ||
                                                                "Location unavailable"}
                                                        </p>

                                                    </div>

                                                </TableCell>

                                                {/* Applied Date */}
                                                <TableCell>
                                                    {formatDate(application.createdAt)}
                                                </TableCell>

                                                {/* Application Status */}
                                                <TableCell>

                                                    <div className="min-w-[140px] space-y-2">

                                                        <Badge
                                                            variant="outline"
                                                            className={statusStyles[application.status]}
                                                        >
                                                            <span className="capitalize">
                                                                {application.status}
                                                            </span>
                                                        </Badge>

                                                        <Select
                                                            value={application.status}
                                                            onValueChange={(value) =>
                                                                void handleApplicationStatusChange(
                                                                    application._id,
                                                                    value
                                                                )
                                                            }
                                                            disabled={updatingApplicationId === application._id}
                                                        >

                                                            <SelectTrigger className="h-8 w-full text-xs">
                                                                <SelectValue placeholder="Update status" />
                                                            </SelectTrigger>

                                                            <SelectContent>

                                                                {applicationStatuses.map((status) => (
                                                                    <SelectItem
                                                                        key={status.value}
                                                                        value={status.value}
                                                                    >
                                                                        {status.label}
                                                                    </SelectItem>
                                                                ))}

                                                            </SelectContent>

                                                        </Select>

                                                    </div>

                                                </TableCell>

                                                {/* Download CV */}
                                                <TableCell>

                                                    <a
                                                        href={`/api/applications/${application._id}/cv`}
                                                        download={application.cvFileName}
                                                        className="inline-flex h-8 items-center justify-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors hover:bg-muted"
                                                        title="Download candidate CV"
                                                    >
                                                        <Download className="h-4 w-4" />
                                                        Download
                                                    </a>

                                                </TableCell>

                                            </TableRow>

                                        ))}

                                    </TableBody>

                                </Table>

                                {/* Pagination */}
                                <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">

                                    <p className="text-sm text-muted-foreground">
                                        Showing {applications.length} of{" "}
                                        {pagination?.total ?? applications.length} applications
                                    </p>

                                    <div className="flex flex-wrap items-center gap-3">

                                        <p className="text-sm text-muted-foreground">
                                            Page {page} of {totalPages}
                                        </p>

                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled={
                                                !pagination?.hasPreviousPage ||
                                                isLoading
                                            }
                                            onClick={() =>
                                                setPage((previous) =>
                                                    Math.max(1, previous - 1)
                                                )
                                            }
                                        >
                                            <ChevronLeft className="mr-1 h-4 w-4" />
                                            Previous
                                        </Button>

                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled={
                                                !pagination?.hasNextPage ||
                                                isLoading
                                            }
                                            onClick={() =>
                                                setPage((previous) => previous + 1)
                                            }
                                        >
                                            Next
                                            <ChevronRight className="ml-1 h-4 w-4" />
                                        </Button>

                                    </div>

                                </div>

                            </>

                        )}

                </CardContent>

            </Card>

        </div>
    );
}
