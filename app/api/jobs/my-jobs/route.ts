import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import Job, { type JobStatus } from "@/models/Job";
import User from "@/models/User";

import {
    AUTH_COOKIE_NAME,
    verifyAuthToken,
} from "@/lib/auth";

// Query parameter validation
const querySchema = z.object({
    search: z.string().trim().max(100).optional(),

    status: z.enum(["active", "closed"]).optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(10),
});

// Escape special regex characters
function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Get company's own jobs
export async function GET(request: NextRequest) {
    await connection();
    try {
        const token = request.cookies.get(
            AUTH_COOKIE_NAME
        )?.value;

        const auth = token
            ? await verifyAuthToken(token)
            : null;

        //  Check authentication
        if (!auth) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Authentication required",
                },
                { status: 401 }
            );
        }

        //  Check company role
        if (auth.role !== "company") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Only companies can access this resource",
                },
                { status: 403 }
            );
        }

        //  Read query parameters
        const params = request.nextUrl.searchParams;

        const validation = querySchema.safeParse({
            search: params.get("search") || undefined,
            status: params.get("status") || undefined,
            page: params.get("page") ?? undefined,
            limit: params.get("limit") ?? undefined,
        });

        if (!validation.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid query parameters",
                    errors: validation.error.issues.map((issue) => ({
                        field: issue.path.join("."),
                        message: issue.message,
                    })),
                },
                { status: 400 }
            );
        }

        const { search, status, page, limit } = validation.data;

        await connectDB();

        //  Verify company account
        const company = await User.findOne({
            _id: auth.userId,
            role: "company",
        }).select("_id");

        if (!company) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Company account is not authorized",
                },
                { status: 403 }
            );
        }


        // Build job filter
        const allowedStatuses: JobStatus[] = status
            ? [status]
            : ["active", "closed"];

        const filter = {
            company: auth.userId,

            status: {
                $in: allowedStatuses,
            },

            ...(search
                ? {
                    title: new RegExp(escapeRegex(search), "i"),
                }
                : {}),
        };


        //  Pagination
        const skip = (page - 1) * limit;

        // 9. Fetch jobs and total count
        const [jobs, total] = await Promise.all([
            Job.find(filter)
                .sort({ createdAt: -1, _id: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Job.countDocuments(filter),
        ]);

        const totalPages = Math.ceil(total / limit);

        //  Return response
        return NextResponse.json(
            {
                success: true,
                message: "Company jobs retrieved successfully",

                jobs,

                pagination: {
                    total,
                    page,
                    limit,
                    totalPages,
                    hasNextPage: page < totalPages,
                    hasPreviousPage: page > 1 && total > 0,
                },
            },
            {
                status: 200,
                headers: {
                    "Cache-Control": "no-store",
                },
            }
        );

    } catch (error) {
        console.error("Get Company Jobs Error:", error);

        return NextResponse.json(
            {
                success: false,
                message: "Something went wrong while retrieving company jobs",
            },
            { status: 500 }
        );
    }
}
