"use client";

import { useEffect, useState, type FormEvent } from "react";

import axios from "axios";

import {
    Search,
    MapPin,
    BriefcaseBusiness,
    Building2,
    Banknote,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
    RefreshCw,
    FileText,
} from "lucide-react";

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
    fetchPublicJobs,
} from "@/features/jobs/jobSlice";

import {
    useAppDispatch,
    useAppSelector,
} from "@/store/hooks";

import {
    submitJobApplication,
} from "@/services/applications.service";

import type {
    JobType,
    PublicJob,
    PublicJobsQuery,
    PublicJobsSort,
} from "@/types/job";

// Constants
const PAGE_SIZE = 10;

// Job Types
const jobTypes: {
    value: JobType;
    label: string;
}[] = [
    { value: "full-time", label: "Full-time" },
    { value: "part-time", label: "Part-time" },
    { value: "internship", label: "Internship" },
    { value: "contract", label: "Contract" },
];

// Experience Levels
const experienceLevels = [
    "entry-level",
    "junior",
    "mid-level",
    "senior",
    "lead",
];

// Validate Job Type
function isJobType(value: string): value is JobType {
    return jobTypes.some(
        (item) => item.value === value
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

// Format Salary
function formatSalary(job: PublicJob): string | null {
    const min = job.salaryMin;
    const max = job.salaryMax;

    if (min === undefined && max === undefined) {
        return null;
    }

    const formatter = new Intl.NumberFormat("en-US");

    if (min !== undefined && max !== undefined) {
        return `${formatter.format(min)} - ${formatter.format(max)}`;
    }

    if (min !== undefined) {
        return `From ${formatter.format(min)}`;
    }

    if (max !== undefined) {
        return `Up to ${formatter.format(max)}`;
    }

    return null;
}

// Candidate Find Jobs Page
export default function CandidateJobsPage() {

    const dispatch = useAppDispatch();

    // Redux State
    const {
        publicJobs,
        publicFetchStatus,
        publicFetchError,
        publicPagination,
    } = useAppSelector((state) => state.jobs);

    // Search State
    const [search, setSearch] = useState("");
    const [location, setLocation] = useState("");

    const [jobTypeFilter, setJobTypeFilter] =
        useState<JobType | "all">("all");

    const [experienceFilter, setExperienceFilter] =
        useState("all");

    const [salaryMin, setSalaryMin] = useState("");
    const [salaryMax, setSalaryMax] = useState("");

    const [sort, setSort] =
        useState<PublicJobsSort>("newest");

    // Search Validation
    const [filterError, setFilterError] =
        useState<string | null>(null);

    // Applied Search Query
    const [query, setQuery] = useState<PublicJobsQuery>({
        page: 1,
        limit: PAGE_SIZE,
        sort: "newest",
    });

    // Application State
    const [selectedJobId, setSelectedJobId] =
        useState<string | null>(null);

    const [cvFile, setCvFile] =
        useState<File | null>(null);

    const [coverLetter, setCoverLetter] =
        useState("");

    const [applyingJobId, setApplyingJobId] =
        useState<string | null>(null);

    const [applyError, setApplyError] =
        useState<string | null>(null);

    const [applySuccess, setApplySuccess] =
        useState<string | null>(null);

    // Fetch Public Jobs
    useEffect(() => {

        const request = dispatch(
            fetchPublicJobs(query)
        );

        // Cancel previous request
        return () => {
            request.abort();
        };

    }, [dispatch, query]);

    // Handle Search and Filters
    function handleSearch(event: FormEvent<HTMLFormElement>) {

        event.preventDefault();

        setFilterError(null);

        const minSalary =
            salaryMin.trim() === ""
                ? undefined
                : Number(salaryMin);

        const maxSalary =
            salaryMax.trim() === ""
                ? undefined
                : Number(salaryMax);

        // Validate Salary
        if (
            (minSalary !== undefined &&
                (!Number.isFinite(minSalary) || minSalary < 0)) ||
            (maxSalary !== undefined &&
                (!Number.isFinite(maxSalary) || maxSalary < 0))
        ) {
            setFilterError("Please enter valid salary values.");
            return;
        }

        if (
            minSalary !== undefined &&
            maxSalary !== undefined &&
            minSalary > maxSalary
        ) {
            setFilterError(
                "Minimum salary cannot exceed maximum salary."
            );
            return;
        }

        // Prepare Search Query
        const nextQuery: PublicJobsQuery = {
            page: 1,
            limit: PAGE_SIZE,
            sort,

            ...(search.trim() && {
                search: search.trim(),
            }),

            ...(location.trim() && {
                location: location.trim(),
            }),

            ...(jobTypeFilter !== "all" && {
                jobType: jobTypeFilter,
            }),

            ...(experienceFilter !== "all" && {
                experienceLevel: experienceFilter,
            }),

            ...(minSalary !== undefined && {
                salaryMin: minSalary,
            }),

            ...(maxSalary !== undefined && {
                salaryMax: maxSalary,
            }),
        };

        setQuery(nextQuery);
    }

    // Reset Search Filters
    function handleResetFilters() {

        setSearch("");
        setLocation("");
        setJobTypeFilter("all");
        setExperienceFilter("all");
        setSalaryMin("");
        setSalaryMax("");
        setSort("newest");

        setFilterError(null);

        setQuery({
            page: 1,
            limit: PAGE_SIZE,
            sort: "newest",
        });
    }

    // Handle Sorting
    function handleSortChange(value: string | null) {

        if (
            value === "newest" ||
            value === "oldest" ||
            value === "salary-high" ||
            value === "salary-low"
        ) {
            setSort(value);

            setQuery((previous) => ({
                ...previous,
                sort: value,
                page: 1,
            }));
        }
    }

    // Open Application Form
    function handleOpenApplication(jobId: string) {

        setSelectedJobId(
            selectedJobId === jobId ? null : jobId
        );

        setCvFile(null);
        setCoverLetter("");

        setApplyError(null);
        setApplySuccess(null);
    }

    // Submit Application
    async function handleApply(jobId: string) {

        if (!cvFile) {
            setApplyError("Please upload your CV.");
            return;
        }

        setApplyingJobId(jobId);

        setApplyError(null);
        setApplySuccess(null);

        try {

            const response = await submitJobApplication(
                jobId,
                cvFile,
                coverLetter
            );

            if (!response.success) {
                throw new Error(response.message);
            }

            setApplySuccess(
                response.message ||
                "Application submitted successfully."
            );

            setSelectedJobId(null);
            setCvFile(null);
            setCoverLetter("");

        } catch (error: unknown) {

            if (axios.isAxiosError<{ message?: string }>(error)) {

                setApplyError(
                    error.response?.data?.message ??
                    "Unable to submit your application."
                );

            } else if (error instanceof Error) {

                setApplyError(error.message);

            } else {

                setApplyError(
                    "Something went wrong while submitting your application."
                );
            }

        } finally {

            setApplyingJobId(null);

        }
    }

    // Refresh Jobs
    function handleRefresh() {
        setQuery((previous) => ({
            ...previous,
        }));
    }

    // Loading State
    const isLoading =
        publicFetchStatus === "idle" ||
        publicFetchStatus === "loading";

    // Pagination
    const currentPage = query.page ?? 1;

    const totalPages =
        publicPagination?.totalPages ?? 0;

    return (
        <div className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                <div>
                    <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                        Find Jobs
                    </h1>

                    <p className="mt-1 text-sm text-muted-foreground">
                        Discover opportunities that match your skills and experience.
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

            {/* Application Success Message */}
            {applySuccess && (
                <div
                    className="rounded-lg border border-green-200 bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400"
                    role="status"
                >
                    {applySuccess}
                </div>
            )}

            {/* Search and Filters */}
            <Card>

                <CardHeader>

                    <CardTitle>
                        Search Opportunities
                    </CardTitle>

                    <CardDescription>
                        Find jobs using keywords and filters.
                    </CardDescription>

                </CardHeader>

                <CardContent>

                    <form
                        onSubmit={handleSearch}
                        className="space-y-4"
                    >

                        {/* Search and Location */}
                        <div className="grid gap-4 md:grid-cols-2">

                            <div className="space-y-2">

                                <label
                                    htmlFor="jobSearch"
                                    className="text-sm font-medium"
                                >
                                    Job Title or Keywords
                                </label>

                                <div className="relative">

                                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                                    <Input
                                        id="jobSearch"
                                        placeholder="e.g. Software Engineer, React"
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        className="pl-9"
                                        maxLength={100}
                                    />

                                </div>

                            </div>

                            <div className="space-y-2">

                                <label
                                    htmlFor="jobLocation"
                                    className="text-sm font-medium"
                                >
                                    Location
                                </label>

                                <div className="relative">

                                    <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                                    <Input
                                        id="jobLocation"
                                        placeholder="e.g. Colombo"
                                        value={location}
                                        onChange={(e) =>
                                            setLocation(e.target.value)
                                        }
                                        className="pl-9"
                                        maxLength={120}
                                    />

                                </div>

                            </div>

                        </div>

                        {/* Job Type and Experience */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                            <div className="space-y-2">

                                <label className="text-sm font-medium">
                                    Job Type
                                </label>

                                <Select
                                    value={jobTypeFilter}
                                    onValueChange={(value) => {
                                        if (
                                            value === "all" ||
                                            (value !== null && isJobType(value))
                                        ) {
                                            setJobTypeFilter(value);
                                        }
                                    }}
                                >

                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="All Job Types" />
                                    </SelectTrigger>

                                    <SelectContent>

                                        <SelectItem value="all">
                                            All Job Types
                                        </SelectItem>

                                        {jobTypes.map((type) => (
                                            <SelectItem
                                                key={type.value}
                                                value={type.value}
                                            >
                                                {type.label}
                                            </SelectItem>
                                        ))}

                                    </SelectContent>

                                </Select>

                            </div>

                            <div className="space-y-2">

                                <label className="text-sm font-medium">
                                    Experience Level
                                </label>

                                <Select
                                    value={experienceFilter}
                                    onValueChange={(value) =>
                                        setExperienceFilter(value ?? "all")
                                    }
                                >

                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="All Levels" />
                                    </SelectTrigger>

                                    <SelectContent>

                                        <SelectItem value="all">
                                            All Levels
                                        </SelectItem>

                                        {experienceLevels.map((level) => (
                                            <SelectItem
                                                key={level}
                                                value={level}
                                            >
                                                {level
                                                    .split("-")
                                                    .map(
                                                        (word) =>
                                                            word.charAt(0).toUpperCase() +
                                                            word.slice(1)
                                                    )
                                                    .join(" ")}
                                            </SelectItem>
                                        ))}

                                    </SelectContent>

                                </Select>

                            </div>

                            {/* Minimum Salary */}
                            <div className="space-y-2">

                                <label
                                    htmlFor="salaryMin"
                                    className="text-sm font-medium"
                                >
                                    Minimum Salary
                                </label>

                                <Input
                                    id="salaryMin"
                                    type="number"
                                    min="0"
                                    step="any"
                                    placeholder="50000"
                                    value={salaryMin}
                                    onChange={(e) =>
                                        setSalaryMin(e.target.value)
                                    }
                                />

                            </div>

                            {/* Maximum Salary */}
                            <div className="space-y-2">

                                <label
                                    htmlFor="salaryMax"
                                    className="text-sm font-medium"
                                >
                                    Maximum Salary
                                </label>

                                <Input
                                    id="salaryMax"
                                    type="number"
                                    min="0"
                                    step="any"
                                    placeholder="100000"
                                    value={salaryMax}
                                    onChange={(e) =>
                                        setSalaryMax(e.target.value)
                                    }
                                />

                            </div>

                        </div>

                        {/* Filter Error */}
                        {filterError && (
                            <p
                                className="text-sm text-destructive"
                                role="alert"
                            >
                                {filterError}
                            </p>
                        )}

                        {/* Search Buttons */}
                        <div className="flex flex-wrap gap-3">

                            <Button
                                type="submit"
                                disabled={isLoading}
                            >
                                <Search className="mr-2 h-4 w-4" />
                                Search Jobs
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleResetFilters}
                            >
                                Reset Filters
                            </Button>

                        </div>

                    </form>

                </CardContent>

            </Card>

            {/* Jobs Section */}
            <Card>

                <CardHeader>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                        <div>

                            <CardTitle>
                                Available Jobs
                            </CardTitle>

                            <CardDescription>
                                {publicPagination
                                    ? `${publicPagination.total} job(s) found`
                                    : "Explore available job opportunities."}
                            </CardDescription>

                        </div>

                        {/* Sorting */}
                        <div className="flex items-center gap-2">

                            <span className="text-sm text-muted-foreground">
                                Sort:
                            </span>

                            <Select
                                value={sort}
                                onValueChange={handleSortChange}
                            >

                                <SelectTrigger className="w-[150px]">
                                    <SelectValue />
                                </SelectTrigger>

                                <SelectContent>

                                    <SelectItem value="newest">
                                        Newest
                                    </SelectItem>

                                    <SelectItem value="oldest">
                                        Oldest
                                    </SelectItem>

                                    <SelectItem value="salary-high">
                                        Salary: High to Low
                                    </SelectItem>

                                    <SelectItem value="salary-low">
                                        Salary: Low to High
                                    </SelectItem>

                                </SelectContent>

                            </Select>

                        </div>

                    </div>

                </CardHeader>

                <CardContent>

                    {/* Loading State */}
                    {isLoading && (

                        <div
                            className="space-y-4"
                            role="status"
                            aria-label="Loading jobs"
                        >

                            {Array.from({ length: 5 }).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-36 w-full"
                                />
                            ))}

                        </div>

                    )}

                    {/* Error State */}
                    {publicFetchStatus === "failed" && (

                        <div className="flex flex-col items-center gap-3 py-12 text-center">

                            <AlertCircle className="h-10 w-10 text-destructive" />

                            <div>

                                <h3 className="font-semibold">
                                    Failed to load jobs
                                </h3>

                                <p className="mt-1 text-sm text-muted-foreground">
                                    {publicFetchError || "Something went wrong."}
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
                        publicFetchStatus === "succeeded" &&
                        publicJobs.length === 0 && (

                            <div className="flex flex-col items-center gap-3 py-12 text-center">

                                <BriefcaseBusiness className="h-10 w-10 text-muted-foreground" />

                                <div>

                                    <h3 className="font-semibold">
                                        No jobs found
                                    </h3>

                                    <p className="mt-1 text-sm text-muted-foreground">
                                        Try changing your search keywords or filters.
                                    </p>

                                </div>

                                <Button
                                    variant="outline"
                                    onClick={handleResetFilters}
                                >
                                    Clear Filters
                                </Button>

                            </div>

                        )}

                    {/* Jobs Data */}
                    {!isLoading &&
                        publicFetchStatus === "succeeded" &&
                        publicJobs.length > 0 && (

                            <div className="space-y-4">

                                {publicJobs.map((job) => (

                                    <Card
                                        key={job._id}
                                        className="border shadow-none"
                                    >

                                        <CardContent className="space-y-4 p-5">

                                            {/* Job Details */}
                                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">

                                                <div className="min-w-0 space-y-2">

                                                    <h3 className="text-lg font-semibold">
                                                        {job.title}
                                                    </h3>

                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">

                                                        <span className="flex items-center gap-1">
                                                            <Building2 className="h-4 w-4" />

                                                            {job.company?.companyName ||
                                                                job.company?.name ||
                                                                "Company"}
                                                        </span>

                                                        <span className="flex items-center gap-1">
                                                            <MapPin className="h-4 w-4" />
                                                            {job.location}
                                                        </span>

                                                        <span className="flex items-center gap-1">
                                                            <BriefcaseBusiness className="h-4 w-4" />
                                                            {job.jobType}
                                                        </span>

                                                    </div>

                                                </div>

                                                <Badge variant="outline">
                                                    Active
                                                </Badge>

                                            </div>

                                            {/* Job Description */}
                                            <p className="text-sm leading-6 text-muted-foreground line-clamp-3">
                                                {job.description}
                                            </p>

                                            {/* Job Information */}
                                            <div className="flex flex-wrap items-center gap-2">

                                                <Badge variant="secondary">
                                                    {job.jobType}
                                                </Badge>

                                                {job.experienceLevel && (
                                                    <Badge variant="secondary">
                                                        {job.experienceLevel}
                                                    </Badge>
                                                )}

                                                {formatSalary(job) && (
                                                    <Badge
                                                        variant="outline"
                                                        className="gap-1"
                                                    >
                                                        <Banknote className="h-3 w-3" />
                                                        {formatSalary(job)}
                                                    </Badge>
                                                )}

                                            </div>

                                            {/* Skills */}
                                            {job.skills && job.skills.length > 0 && (

                                                <div className="flex flex-wrap gap-2">

                                                    {job.skills.slice(0, 8).map((skill) => (
                                                        <Badge
                                                            key={skill}
                                                            variant="outline"
                                                        >
                                                            {skill}
                                                        </Badge>
                                                    ))}

                                                    {job.skills.length > 8 && (
                                                        <Badge variant="outline">
                                                            +{job.skills.length - 8} more
                                                        </Badge>
                                                    )}

                                                </div>

                                            )}

                                            {/* Footer */}
                                            <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">

                                                <p className="text-xs text-muted-foreground">
                                                    Posted: {formatDate(job.createdAt)}
                                                </p>

                                                <Button
                                                    onClick={() =>
                                                        handleOpenApplication(job._id)
                                                    }
                                                    disabled={
                                                        applyingJobId !== null
                                                    }
                                                >
                                                    <FileText className="mr-2 h-4 w-4" />

                                                    {selectedJobId === job._id
                                                        ? "Close Application"
                                                        : "Apply Now"}
                                                </Button>

                                            </div>

                                            {/* Application Form */}
                                            {selectedJobId === job._id && (

                                                <form
                                                    onSubmit={(event) => {
                                                        event.preventDefault();
                                                        void handleApply(job._id);
                                                    }}
                                                    className="space-y-4 rounded-lg border bg-muted/20 p-4"
                                                >

                                                    <div>

                                                        <h4 className="font-semibold">
                                                            Apply for {job.title}
                                                        </h4>

                                                        <p className="mt-1 text-sm text-muted-foreground">
                                                            Upload your CV and submit your application.
                                                        </p>

                                                    </div>

                                                    {/* CV Upload */}
                                                    <div className="space-y-2">

                                                        <label
                                                            htmlFor={`cv-${job._id}`}
                                                            className="text-sm font-medium"
                                                        >
                                                            Upload CV (PDF) *
                                                        </label>

                                                        <Input
                                                            id={`cv-${job._id}`}
                                                            type="file"
                                                            accept=".pdf,application/pdf"
                                                            required
                                                            onChange={(event) =>
                                                                setCvFile(
                                                                    event.target.files?.[0] ?? null
                                                                )
                                                            }
                                                        />

                                                        {cvFile && (
                                                            <p className="text-xs text-muted-foreground">
                                                                Selected: {cvFile.name}
                                                            </p>
                                                        )}

                                                    </div>

                                                    {/* Cover Letter */}
                                                    <div className="space-y-2">

                                                        <label
                                                            htmlFor={`cover-${job._id}`}
                                                            className="text-sm font-medium"
                                                        >
                                                            Cover Letter
                                                        </label>

                                                        <Textarea
                                                            id={`cover-${job._id}`}
                                                            placeholder="Introduce yourself and explain why you are suitable for this position..."
                                                            value={coverLetter}
                                                            onChange={(event) =>
                                                                setCoverLetter(event.target.value)
                                                            }
                                                            maxLength={5000}
                                                            rows={4}
                                                        />

                                                    </div>

                                                    {/* Application Error */}
                                                    {applyError && (

                                                        <p
                                                            className="text-sm text-destructive"
                                                            role="alert"
                                                        >
                                                            {applyError}
                                                        </p>

                                                    )}

                                                    {/* Form Buttons */}
                                                    <div className="flex flex-wrap gap-3">

                                                        <Button
                                                            type="submit"
                                                            disabled={
                                                                applyingJobId === job._id ||
                                                                !cvFile
                                                            }
                                                        >
                                                            {applyingJobId === job._id
                                                                ? "Submitting..."
                                                                : "Submit Application"}
                                                        </Button>

                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            disabled={
                                                                applyingJobId === job._id
                                                            }
                                                            onClick={() => {
                                                                setSelectedJobId(null);
                                                                setCvFile(null);
                                                                setCoverLetter("");
                                                                setApplyError(null);
                                                            }}
                                                        >
                                                            Cancel
                                                        </Button>

                                                    </div>

                                                </form>

                                            )}

                                        </CardContent>

                                    </Card>

                                ))}

                                {/* Pagination */}
                                <div className="flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">

                                    <p className="text-sm text-muted-foreground">
                                        Showing {publicJobs.length} of{" "}
                                        {publicPagination?.total ?? publicJobs.length} jobs
                                    </p>

                                    <div className="flex flex-wrap items-center gap-3">

                                        <p className="text-sm text-muted-foreground">
                                            Page {currentPage} of {totalPages}
                                        </p>

                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled={
                                                !publicPagination?.hasPreviousPage ||
                                                isLoading
                                            }
                                            onClick={() =>
                                                setQuery((previous) => ({
                                                    ...previous,
                                                    page: Math.max(
                                                        1,
                                                        (previous.page ?? 1) - 1
                                                    ),
                                                }))
                                            }
                                        >
                                            <ChevronLeft className="mr-1 h-4 w-4" />
                                            Previous
                                        </Button>

                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled={
                                                !publicPagination?.hasNextPage ||
                                                isLoading
                                            }
                                            onClick={() =>
                                                setQuery((previous) => ({
                                                    ...previous,
                                                    page: (previous.page ?? 1) + 1,
                                                }))
                                            }
                                        >
                                            Next
                                            <ChevronRight className="ml-1 h-4 w-4" />
                                        </Button>

                                    </div>

                                </div>

                            </div>

                        )}

                </CardContent>

            </Card>

        </div>
    );
}