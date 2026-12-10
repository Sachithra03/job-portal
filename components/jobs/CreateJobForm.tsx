
"use client";

import { useState, type FormEvent } from "react";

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

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type {
    CreateJobInput,
    JobType,
} from "@/types/job";

// Component Props
interface CreateJobFormProps {
    onSubmit: (data: CreateJobInput) => void | Promise<unknown>;
    isSubmitting?: boolean;
    serverError?: string | null;
    initialData?: Partial<CreateJobInput>;
    submitLabel?: string;
}

export default function CreateJobForm({
    onSubmit,
    isSubmitting = false,
    serverError,
    initialData,
    submitLabel = "Post Job",
}: CreateJobFormProps) {

    // Initial Form Values
    const initialTitle = initialData?.title ?? "";
    const initialDescription = initialData?.description ?? "";
    const initialLocation = initialData?.location ?? "";
    const initialJobType = initialData?.jobType ?? "full-time";

    const initialSalaryMin =
        initialData?.salaryMin !== undefined
            ? String(initialData.salaryMin)
            : "";

    const initialSalaryMax =
        initialData?.salaryMax !== undefined
            ? String(initialData.salaryMax)
            : "";

    const initialExperienceLevel =
        initialData?.experienceLevel ?? "";

    const initialSkills =
        initialData?.skills?.join(", ") ?? "";

    // Form State
    const [title, setTitle] = useState(initialTitle);
    const [description, setDescription] = useState(initialDescription);
    const [location, setLocation] = useState(initialLocation);

    const [jobType, setJobType] =
        useState<JobType>(initialJobType);

    const [salaryMin, setSalaryMin] =
        useState(initialSalaryMin);

    const [salaryMax, setSalaryMax] =
        useState(initialSalaryMax);

    const [experienceLevel, setExperienceLevel] =
        useState(initialExperienceLevel);

    const [skillsInput, setSkillsInput] =
        useState(initialSkills);

    // Error States
    const [validationError, setValidationError] =
        useState<string | null>(null);

    const [submissionError, setSubmissionError] =
        useState<string | null>(null);

    // Reset Form After Successful Creation
    function resetForm() {
        setTitle("");
        setDescription("");
        setLocation("");
        setJobType("full-time");
        setSalaryMin("");
        setSalaryMax("");
        setExperienceLevel("");
        setSkillsInput("");

        setValidationError(null);
        setSubmissionError(null);
    }

    // Handle Form Submission
    async function handleSubmit(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (isSubmitting) return;

        setValidationError(null);
        setSubmissionError(null);

        // Trim Text Values
        const trimmedTitle = title.trim();
        const trimmedDescription = description.trim();
        const trimmedLocation = location.trim();

        // Validate Job Title
        if (trimmedTitle.length < 3) {
            setValidationError(
                "Job title must contain at least 3 characters"
            );
            return;
        }

        if (trimmedTitle.length > 120) {
            setValidationError(
                "Job title cannot exceed 120 characters"
            );
            return;
        }

        // Validate Description
        if (trimmedDescription.length < 20) {
            setValidationError(
                "Description must contain at least 20 characters"
            );
            return;
        }

        // Validate Location
        if (trimmedLocation.length < 2) {
            setValidationError(
                "Location must contain at least 2 characters"
            );
            return;
        }

        // Convert Salary Values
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
            setValidationError(
                "Salary must be a valid positive number"
            );
            return;
        }

        // Validate Salary Range
        if (
            minSalary !== undefined &&
            maxSalary !== undefined &&
            minSalary > maxSalary
        ) {
            setValidationError(
                "Minimum salary cannot exceed maximum salary"
            );
            return;
        }

        // Convert Comma-Separated Skills Into Array
        const skills = skillsInput
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean);

        // Validate Skills
        if (skills.length > 30) {
            setValidationError(
                "Maximum 30 skills are allowed"
            );
            return;
        }

        // Prepare Job Data
        const jobData: CreateJobInput = {
            title: trimmedTitle,
            description: trimmedDescription,
            location: trimmedLocation,
            jobType,
            skills,

            ...(minSalary !== undefined && {
                salaryMin: minSalary,
            }),

            ...(maxSalary !== undefined && {
                salaryMax: maxSalary,
            }),

            ...(experienceLevel.trim() && {
                experienceLevel: experienceLevel.trim(),
            }),
        };

        // Submit Job Data
        try {
            await onSubmit(jobData);

            // Reset only after successful creation
            // Keep existing values when editing
            if (!initialData) {
                resetForm();
            }

        } catch (error: unknown) {

            // Handle Redux unwrap errors and normal errors
            const message =
                typeof error === "string"
                    ? error
                    : error instanceof Error
                        ? error.message
                        : "Unable to save job. Please try again.";

            setSubmissionError(message);
        }
    }

    return (
        <Card>

            {/* Card Header */}
            <CardHeader>
                <CardTitle>
                    {initialData
                        ? "Edit Job Details"
                        : "Job Details"}
                </CardTitle>

                <CardDescription>
                    {initialData
                        ? "Update the details of your job vacancy."
                        : "Enter the details of the job vacancy you want to publish."}
                </CardDescription>
            </CardHeader>

            <CardContent>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    {/* Job Title */}
                    <div className="space-y-2">
                        <label
                            htmlFor="title"
                            className="text-sm font-medium"
                        >
                            Job Title *
                        </label>

                        <Input
                            id="title"
                            placeholder="e.g. Software Engineer"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            minLength={3}
                            maxLength={120}
                            required
                        />
                    </div>

                    {/* Job Description */}
                    <div className="space-y-2">
                        <label
                            htmlFor="description"
                            className="text-sm font-medium"
                        >
                            Job Description *
                        </label>

                        <Textarea
                            id="description"
                            placeholder="Describe the job responsibilities and requirements..."
                            value={description}
                            onChange={(e) =>
                                setDescription(e.target.value)
                            }
                            minLength={20}
                            maxLength={10000}
                            rows={6}
                            required
                        />
                    </div>

                    {/* Location */}
                    <div className="space-y-2">
                        <label
                            htmlFor="location"
                            className="text-sm font-medium"
                        >
                            Location *
                        </label>

                        <Input
                            id="location"
                            placeholder="e.g. Colombo, Sri Lanka"
                            value={location}
                            onChange={(e) =>
                                setLocation(e.target.value)
                            }
                            minLength={2}
                            maxLength={120}
                            required
                        />
                    </div>

                    {/* Job Type */}
                    <div className="space-y-2">
                        <label
                            htmlFor="jobType"
                            className="text-sm font-medium"
                        >
                            Job Type *
                        </label>

                        <Select
                            value={jobType}
                            onValueChange={(value) => {
                                if (value) {
                                    setJobType(value as JobType);
                                }
                            }}
                        >
                            <SelectTrigger
                                id="jobType"
                                className="w-full"
                            >
                                <SelectValue placeholder="Select job type" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="full-time">
                                    Full-time
                                </SelectItem>

                                <SelectItem value="part-time">
                                    Part-time
                                </SelectItem>

                                <SelectItem value="internship">
                                    Internship
                                </SelectItem>

                                <SelectItem value="contract">
                                    Contract
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Salary */}
                    <div className="grid gap-4 sm:grid-cols-2">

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

                    {/* Experience Level */}
                    <div className="space-y-2">
                        <label
                            htmlFor="experienceLevel"
                            className="text-sm font-medium"
                        >
                            Experience Level
                        </label>

                        <Select
                            value={experienceLevel || null}
                            onValueChange={(value) =>
                                setExperienceLevel(value ?? "")
                            }
                        >
                            <SelectTrigger
                                id="experienceLevel"
                                className="w-full"
                            >
                                <SelectValue placeholder="Select experience level" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="entry-level">
                                    Entry Level
                                </SelectItem>

                                <SelectItem value="junior">
                                    Junior
                                </SelectItem>

                                <SelectItem value="mid-level">
                                    Mid Level
                                </SelectItem>

                                <SelectItem value="senior">
                                    Senior
                                </SelectItem>

                                <SelectItem value="lead">
                                    Lead
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Skills */}
                    <div className="space-y-2">
                        <label
                            htmlFor="skills"
                            className="text-sm font-medium"
                        >
                            Required Skills
                        </label>

                        <Input
                            id="skills"
                            placeholder="React, Node.js, MongoDB"
                            value={skillsInput}
                            onChange={(e) =>
                                setSkillsInput(e.target.value)
                            }
                        />

                        <p className="text-xs text-muted-foreground">
                            Separate skills using commas.
                        </p>
                    </div>

                    {/* Error Messages */}
                    {(validationError ||
                        submissionError ||
                        serverError) && (
                        <p
                            className="text-sm text-destructive"
                            role="alert"
                        >
                            {validationError ||
                                submissionError ||
                                serverError}
                        </p>
                    )}

                    {/* Submit Button */}
                    <Button
                        type="submit"
                        className="w-full"
                        disabled={isSubmitting}
                    >
                        {isSubmitting
                            ? "Saving..."
                            : submitLabel}
                    </Button>

                </form>

            </CardContent>
        </Card>
    );
}
