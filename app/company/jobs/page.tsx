"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
    AlertCircle,
    BriefcaseBusiness,
    ChevronLeft,
    ChevronRight,
    Plus,
    RefreshCw,
    Search,
    X,
    Pencil,
    Trash2,
    Power,
} from "lucide-react";

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import CreateJobForm from "@/components/jobs/CreateJobForm";

import { Input } from "@/components/ui/input";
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    fetchCompanyJobs,
    updateJob,
    deleteJob,
    resetUpdateJobStatus,
    resetDeleteJobStatus,
} from "@/features/jobs/jobSlice";

import {
    useAppDispatch,
    useAppSelector,
} from "@/store/hooks";

import type {
    Job,
    JobStatus,
    CreateJobInput,
} from "@/types/job";

// Constants
const PAGE_SIZE = 10;

type StatusFilter = "all" | JobStatus;

// Status badge styles
const statusStyles: Record<JobStatus, string> = {
    active:
        "border-green-200 bg-green-500/10 text-green-700 dark:text-green-400",

    closed:
        "border-muted bg-muted text-muted-foreground",
};

const statusLabels: Record<JobStatus, string> = {
    active: "Active",
    closed: "Inactive",
};

// Format salary
function formatSalary(job: Job): string {
    const { salaryMin, salaryMax } = job;

    const format = (value: number) =>
        value.toLocaleString("en-US");

    if (salaryMin === undefined && salaryMax === undefined) {
        return "Not specified";
    }

    if (salaryMin !== undefined && salaryMax !== undefined) {
        return `${format(salaryMin)} - ${format(salaryMax)}`;
    }

    if (salaryMin !== undefined) {
        return `From ${format(salaryMin)}`;
    }

    if (salaryMax !== undefined) {
        return `Up to ${format(salaryMax)}`;
    }

    return "Not specified";
}

// Format job type
function formatJobType(jobType: Job["jobType"]): string {
    return jobType
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

// Format date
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

// Company Jobs Page
export default function CompanyJobsPage() {

    const dispatch = useAppDispatch();

    // Redux State
    const {
        jobs,
        fetchStatus,
        fetchError,
        pagination,

        updateStatus,
        updateError,

        deleteStatus,
        deleteError,

    } = useAppSelector((state) => state.jobs);

    // Local UI State
    const [searchInput, setSearchInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    const [statusFilter, setStatusFilter] =
        useState<StatusFilter>("all");

    const [page, setPage] = useState(1);

    const [refreshKey, setRefreshKey] = useState(0);

    const [statusMessage, setStatusMessage] =
        useState<string | null>(null);

    // Selected Job for Editing
    const [selectedJob, setSelectedJob] =
        useState<Job | null>(null);

    // Edit Dialog State
    const [isEditDialogOpen, setIsEditDialogOpen] =
        useState(false);

    // Selected Job for Deleting
    const [selectedJobToDelete, setSelectedJobToDelete] =
        useState<Job | null>(null);

    // Delete Dialog State
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] =
        useState(false);

    // Live Search with Debouncing
    useEffect(() => {

        const timeoutId = setTimeout(() => {

            setPage(1);
            setSearchQuery(searchInput.trim());

        }, 400);

        return () => {
            clearTimeout(timeoutId);
        };

    }, [searchInput]);

    // Fetch Company Jobs
    useEffect(() => {

        const request = dispatch(
            fetchCompanyJobs({
                ...(searchQuery ? { search: searchQuery } : {}),

                ...(statusFilter !== "all"
                    ? { status: statusFilter }
                    : {}),

                page,
                limit: PAGE_SIZE,
            })
        );

        // Cancel previous request when dependencies change
        return () => {
            request.abort();
        };

    }, [
        dispatch,
        searchQuery,
        statusFilter,
        page,
        refreshKey,
    ]);

    // Handle Status Filter
    function handleStatusChange(value: string | null) {

        if (
            value === "all" ||
            value === "active" ||
            value === "closed"
        ) {
            setStatusFilter(value);
            setPage(1);
            setStatusMessage(null);
        }
    }

    // Open Edit Dialog
    function handleOpenEdit(job: Job) {

        dispatch(resetUpdateJobStatus());
        setStatusMessage(null);

        setSelectedJob(job);

        setIsEditDialogOpen(true);
    }

    // Toggle visibility without deleting the job or its applications.
    async function handleToggleJobStatus(job: Job) {
        if (updateStatus === "loading") return;

        const nextStatus: JobStatus =
            job.status === "active" ? "closed" : "active";

        setStatusMessage(null);

        const result = await dispatch(
            updateJob({
                jobId: job._id,
                data: {
                    status: nextStatus,
                },
            })
        );

        if (updateJob.fulfilled.match(result)) {
            setStatusMessage(
                nextStatus === "active"
                    ? "Job activated successfully."
                    : "Job deactivated successfully."
            );

            dispatch(resetUpdateJobStatus());

            // Remove a toggled job from a filtered page when needed.
            if (
                statusFilter !== "all" &&
                jobs.length === 1 &&
                page > 1
            ) {
                setPage((previous) => Math.max(1, previous - 1));
            } else {
                handleRefresh();
            }
        }
    }

    // Handle Edit Dialog Close
    function handleEditDialogChange(open: boolean) {

        setIsEditDialogOpen(open);

        if (!open) {
            setSelectedJob(null);
            dispatch(resetUpdateJobStatus());
        }
    }

    // Update Job
    async function handleUpdateJob(data: CreateJobInput) {
        if (!selectedJob) return;

        await dispatch(
            updateJob({
                jobId: selectedJob._id,
                data,
            })
        ).unwrap();

        setIsEditDialogOpen(false);
        setSelectedJob(null);

        dispatch(resetUpdateJobStatus());
    }

    // Open Delete Dialog
    function handleOpenDelete(job: Job) {

        dispatch(resetDeleteJobStatus());
        setStatusMessage(null);

        setSelectedJobToDelete(job);

        setIsDeleteDialogOpen(true);
    }

    // Handle Delete Dialog Close
    function handleDeleteDialogChange(open: boolean) {

        setIsDeleteDialogOpen(open);

        if (!open) {
            setSelectedJobToDelete(null);
            dispatch(resetDeleteJobStatus());
        }
    }

    // Confirm Job Deletion
    async function handleConfirmDelete() {

        if (!selectedJobToDelete) return;

        const result = await dispatch(
            deleteJob(selectedJobToDelete._id)
        );

        if (deleteJob.fulfilled.match(result)) {

            setIsDeleteDialogOpen(false);
            setSelectedJobToDelete(null);

            dispatch(resetDeleteJobStatus());

            // If last job on current page, go to previous page
            if (jobs.length === 1 && page > 1) {
                setPage((previous) => Math.max(1, previous - 1));
            } else {
                handleRefresh();
            }
        }
    }

    // Refresh Jobs
    function handleRefresh() {
        setRefreshKey((previous) => previous + 1);
    }

    const isLoading =
        fetchStatus === "loading" ||
        fetchStatus === "idle";

    const totalPages = pagination?.totalPages ?? 0;

    return (
        <div className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>
                    <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                        Manage Jobs
                    </h1>

                    <p className="mt-1 text-sm text-muted-foreground">
                        View, search and manage your job vacancies.
                    </p>
                </div>

                <div className="flex items-center gap-2">

                    <Button
                        variant="outline"
                        onClick={handleRefresh}
                        disabled={isLoading}
                    >
                        <RefreshCw className="mr-2 h-4 w-4" />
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

            {statusMessage && (
                <p
                    className="text-sm text-green-700 dark:text-green-400"
                    role="status"
                >
                    {statusMessage}
                </p>
            )}

            {updateError && !isEditDialogOpen && (
                <p className="text-sm text-destructive" role="alert">
                    {updateError}
                </p>
            )}

            {/* Search and Filter */}
            <Card>

                <CardContent className="pt-6">

                    <div className="flex flex-col gap-3 sm:flex-row">

                        {/* Live Search Input */}
                        <div className="relative flex-1">

                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                            <Input
                                placeholder="Search by job title..."
                                value={searchInput}
                                onChange={(event) =>
                                    setSearchInput(event.target.value)
                                }
                                className="pl-9 pr-10"
                                maxLength={100}
                            />

                            {/* Clear Search Button */}
                            {searchInput.length > 0 && (

                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchInput("");
                                        setSearchQuery("");
                                        setPage(1);
                                    }}
                                    aria-label="Clear search"
                                    title="Clear search"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                    <X className="h-4 w-4" />
                                </button>

                            )}

                        </div>

                        {/* Status Filter */}
                        <Select
                            value={statusFilter}
                            onValueChange={handleStatusChange}
                        >

                            <SelectTrigger className="w-full sm:w-[180px]">

                                <SelectValue placeholder="Filter by status" />

                            </SelectTrigger>

                            <SelectContent>

                                <SelectItem value="all">
                                    All Status
                                </SelectItem>

                                <SelectItem value="active">
                                    Active
                                </SelectItem>

                                <SelectItem value="closed">
                                    Closed
                                </SelectItem>

                            </SelectContent>

                        </Select>

                    </div>

                </CardContent>

            </Card>

            {/* Jobs Table */}
            <Card>

                <CardHeader>

                    <CardTitle>
                        Your Job Postings
                    </CardTitle>

                    <CardDescription>
                        {pagination
                            ? `${pagination.total} job(s) found`
                            : "View all your posted jobs."}
                    </CardDescription>

                </CardHeader>

                <CardContent>

                    {/* Loading State */}
                    {isLoading && (

                        <div
                            className="space-y-3"
                            role="status"
                            aria-label="Loading jobs"
                        >
                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-12 w-full"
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
                                    Failed to load jobs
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
                        jobs.length === 0 && (

                            <div className="flex flex-col items-center gap-3 py-12 text-center">

                                <BriefcaseBusiness className="h-10 w-10 text-muted-foreground" />

                                <div>
                                    <h3 className="font-semibold">
                                        No jobs found
                                    </h3>

                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {searchQuery || statusFilter !== "all"
                                            ? "Try changing your search or filters."
                                            : "You haven't posted any jobs yet."}
                                    </p>
                                </div>

                                <Link
                                    href="/company/jobs/new"
                                    className="text-sm font-medium text-primary hover:underline"
                                >
                                    Post your first job
                                </Link>

                            </div>

                        )}

                    {/* Jobs Data Table */}
                    {!isLoading &&
                        fetchStatus === "succeeded" &&
                        jobs.length > 0 && (

                            <>

                                <Table>

                                    <TableHeader>
                                        <TableRow>

                                            <TableHead>Job Title</TableHead>

                                            <TableHead>Location</TableHead>

                                            <TableHead>Job Type</TableHead>

                                            <TableHead>Salary Range</TableHead>

                                            <TableHead>Posted Date</TableHead>

                                            <TableHead>Status</TableHead>

                                            <TableHead className="text-center"> Actions </TableHead>

                                        </TableRow>
                                    </TableHeader>

                                    <TableBody>

                                        {jobs.map((job) => (

                                            <TableRow key={job._id}>

                                                {/* Job Title */}
                                                <TableCell className="font-medium">
                                                    {job.title}
                                                </TableCell>

                                                {/* Location */}
                                                <TableCell>
                                                    {job.location}
                                                </TableCell>

                                                {/* Job Type */}
                                                <TableCell>
                                                    {formatJobType(job.jobType)}
                                                </TableCell>

                                                {/* Salary */}
                                                <TableCell>
                                                    {formatSalary(job)}
                                                </TableCell>

                                                {/* Posted Date */}
                                                <TableCell>
                                                    {formatDate(job.createdAt)}
                                                </TableCell>

                                                {/* Status */}
                                                <TableCell>

                                                    <Badge
                                                        variant="outline"
                                                        className={statusStyles[job.status]}
                                                    >
                                                        <span className="capitalize">
                                                            {statusLabels[job.status]}
                                                        </span>
                                                    </Badge>

                                                </TableCell>

                                                {/* Actions */}
                                                <TableCell>
                                                    <div className="flex items-center justify-end gap-2">

                                                        {/* Toggle Status Button */}
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() =>
                                                                void handleToggleJobStatus(job)
                                                            }
                                                            disabled={updateStatus === "loading"}
                                                        >
                                                            <Power className="mr-1 h-4 w-4" />
                                                            {job.status === "active"
                                                                ? "Deactivate"
                                                                : "Activate"}
                                                        </Button>

                                                        {/* Edit Button */}
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleOpenEdit(job)}
                                                            disabled={updateStatus === "loading"}
                                                        >
                                                            <Pencil className="mr-1 h-4 w-4" />
                                                            Edit
                                                        </Button>

                                                        {/* Delete Button */}
                                                        <Button
                                                            variant="destructive"
                                                            size="sm"
                                                            onClick={() => handleOpenDelete(job)}
                                                        >
                                                            <Trash2 className="mr-1 h-4 w-4" />
                                                            Delete
                                                        </Button>

                                                    </div>
                                                </TableCell>

                                            </TableRow>

                                        ))}

                                    </TableBody>

                                </Table>

                                {/* Pagination */}
                                <div className="mt-5 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">

                                    <p className="text-sm text-muted-foreground">
                                        Showing {jobs.length} of {pagination?.total ?? jobs.length} jobs
                                    </p>

                                    <div className="flex items-center gap-3">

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

                                        {/* Edit Job Dialog */}
                                        <Dialog
                                            open={isEditDialogOpen}
                                            onOpenChange={handleEditDialogChange}
                                        >
                                            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">

                                                <DialogHeader>
                                                    <DialogTitle>
                                                        Edit Job
                                                    </DialogTitle>

                                                    <DialogDescription>
                                                        Update your job vacancy details.
                                                    </DialogDescription>
                                                </DialogHeader>

                                                {selectedJob && (
                                                    <CreateJobForm
                                                        key={selectedJob?._id ?? "new"}
                                                        initialData={selectedJob}
                                                        onSubmit={handleUpdateJob}
                                                        isSubmitting={updateStatus === "loading"}
                                                        serverError={updateError}
                                                        submitLabel="Update Job"
                                                    />
                                                )}

                                            </DialogContent>
                                        </Dialog>
                                        {/* Delete Confirmation Dialog */}
                                        <Dialog
                                            open={isDeleteDialogOpen}
                                            onOpenChange={handleDeleteDialogChange}
                                        >
                                            <DialogContent>

                                                <DialogHeader>

                                                    <DialogTitle>
                                                        Delete Job?
                                                    </DialogTitle>

                                                    <DialogDescription>
                                                        Are you sure you want to delete this job?
                                                        This action will remove it from your job listings.
                                                    </DialogDescription>

                                                </DialogHeader>

                                                {selectedJobToDelete && (
                                                    <p className="text-sm font-medium">
                                                        {selectedJobToDelete.title}
                                                    </p>
                                                )}

                                                {deleteError && (
                                                    <p className="text-sm text-destructive" role="alert">
                                                        {deleteError}
                                                    </p>
                                                )}

                                                <DialogFooter>

                                                    <Button
                                                        variant="outline"
                                                        onClick={() => handleDeleteDialogChange(false)}
                                                        disabled={deleteStatus === "loading"}
                                                    >
                                                        Cancel
                                                    </Button>

                                                    <Button
                                                        variant="destructive"
                                                        onClick={() => void handleConfirmDelete()}
                                                        disabled={deleteStatus === "loading"}
                                                    >
                                                        {deleteStatus === "loading"
                                                            ? "Deleting..."
                                                            : "Confirm Delete"}
                                                    </Button>

                                                </DialogFooter>

                                            </DialogContent>
                                        </Dialog>

                                    </div>

                                </div>

                            </>

                        )}

                </CardContent>

            </Card>

        </div>
    );
}
