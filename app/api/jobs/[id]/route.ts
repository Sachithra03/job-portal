import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import Job from "@/models/Job";
import User from "@/models/User";

import {
  AUTH_COOKIE_NAME,
  verifyAuthToken,
} from "@/lib/auth";


const updateJobSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),

  description: z.string().trim().min(20).max(10000).optional(),

  location: z.string().trim().min(2).max(120).optional(),

  jobType: z.enum([
    "full-time",
    "part-time",
    "internship",
    "contract",
  ]).optional(),

  salaryMin: z.number().min(0).optional(),

  salaryMax: z.number().min(0).optional(),

  experienceLevel: z.string().trim().max(100).optional(),

  skills: z.array(
    z.string().trim().min(1)
  ).max(30).optional(),

  status: z.enum(["active", "closed"]).optional(),

}).strict().refine(
  (data) => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided",
  }
);


interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET Single Job
export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    // Validate MongoDB ObjectId
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid job ID",
        },
        { status: 400 }
      );
    }

    await connectDB();

    // Find active job
    const job = await Job.findOne({
      _id: id,
      status: "active",
    })
      .populate("company", "name companyName")
      .lean();

    // Check job existence
    if (!job) {
      return NextResponse.json(
        {
          success: false,
          message: "Job not found",
        },
        { status: 404 }
      );
    }

    // Return job details
    return NextResponse.json(
      {
        success: true,
        message: "Job retrieved successfully",
        job,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    console.error("Get Single Job Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while retrieving the job",
      },
      { status: 500 }
    );
  }
}



// Update Job API
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    //  Get authentication token
    const token = request.cookies.get(
      AUTH_COOKIE_NAME
    )?.value;

    const auth = token
      ? await verifyAuthToken(token)
      : null;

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
          message: "Only companies can update jobs",
        },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid job ID",
        },
        { status: 400 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request body",
        },
        { status: 400 }
      );
    }

    //  Validate update data
    const validation = updateJobSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed",
          errors: validation.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify current user role in the database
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

    //  Find job owned by the logged-in company
    const job = await Job.findOne({
      _id: id,
      company: auth.userId,
      status: { $in: ["active", "closed"] },
    });

    if (!job) {
      return NextResponse.json(
        {
          success: false,
          message: "Job not found",
        },
        { status: 404 }
      );
    }

    //  Validate the final salary range
    const salaryMin =
      validation.data.salaryMin ?? job.salaryMin;

    const salaryMax =
      validation.data.salaryMax ?? job.salaryMax;

    if (
      salaryMin !== undefined &&
      salaryMax !== undefined &&
      salaryMin > salaryMax
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Minimum salary cannot exceed maximum salary",
        },
        { status: 400 }
      );
    }

    //Update and save
    job.set(validation.data);
    await job.save();

    return NextResponse.json(
      {
        success: true,
        message: "Job updated successfully",
        job,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    console.error("Update Job Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while updating the job",
      },
      { status: 500 }
    );
  }
}



// Delete Job API
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    //  Get authentication token
    const token = request.cookies.get(
      AUTH_COOKIE_NAME
    )?.value;

    const auth = token
      ? await verifyAuthToken(token)
      : null;

    if (!auth) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required",
        },
        { status: 401 }
      );
    }

    if (auth.role !== "company") {
      return NextResponse.json(
        {
          success: false,
          message: "Only companies can delete jobs",
        },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid job ID",
        },
        { status: 400 }
      );
    }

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

    //  Soft delete the job
    const job = await Job.findOneAndUpdate(
      {
        _id: id,
        company: auth.userId,
        status: { $in: ["active", "closed"] },
      },
      {
        $set: {
          status: "deleted",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    //  Check job existence and ownership
    if (!job) {
      return NextResponse.json(
        {
          success: false,
          message: "Job not found",
        },
        { status: 404 }
      );
    }

    //  Return success response
    return NextResponse.json(
      {
        success: true,
        message: "Job deleted successfully",
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Delete Job Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while deleting the job",
      },
      { status: 500 }
    );
  }
}
