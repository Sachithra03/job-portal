
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Job from "@/models/Job";
import Application from "@/models/Application";

import {
  AUTH_COOKIE_NAME,
  verifyAuthToken,
} from "@/lib/auth";

import {
  saveCVToMongoDB,
  CVValidationError,
} from "@/lib/cv-storage";

import { getCVBucket } from "@/lib/gridfs";

// Application validation schema
const applicationSchema = z.object({
  jobId: z.string().regex(
    /^[0-9a-fA-F]{24}$/,
    "Invalid job ID"
  ),

  coverLetter: z.string()
    .trim()
    .max(5000)
    .optional(),
});

// Apply for a job
export async function POST(request: NextRequest) {
  try {
    //  Get authentication token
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

    //  Check candidate role
    if (auth.role !== "candidate") {
      return NextResponse.json(
        {
          success: false,
          message: "Only candidates can apply for jobs",
        },
        { status: 403 }
      );
    }

    //  Read multipart form data
    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid form data",
        },
        { status: 400 }
      );
    }

    //  Validate application fields
    const validation = applicationSchema.safeParse({
      jobId: formData.get("jobId"),
      coverLetter:
        formData.get("coverLetter") ?? undefined,
    });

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

    const { jobId, coverLetter } = validation.data;

    //  Check CV file
    const cv = formData.get("cv");

    if (!(cv instanceof File) || cv.size === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "CV file is required",
        },
        { status: 400 }
      );
    }

    await connectDB();

    //  Verify candidate account
    const candidate = await User.findOne({
      _id: auth.userId,
      role: "candidate",
    }).select("_id");

    if (!candidate) {
      return NextResponse.json(
        {
          success: false,
          message: "Candidate account is not authorized",
        },
        { status: 403 }
      );
    }

    //  Check job availability
    const job = await Job.findOne({
      _id: jobId,
      status: "active",
    }).select("_id");

    if (!job) {
      return NextResponse.json(
        {
          success: false,
          message: "Job not found or no longer available",
        },
        { status: 404 }
      );
    }

    await Application.init();

    //  Check duplicate application
    const existingApplication = await Application.exists({
      job: jobId,
      candidate: auth.userId,
    });

    if (existingApplication) {
      return NextResponse.json(
        {
          success: false,
          message: "You have already applied for this job",
        },
        { status: 409 }
      );
    }

    const cvData = await saveCVToMongoDB(cv);

    //  Create application document
    try {
      const application = await Application.create({
        job: jobId,
        candidate: auth.userId,
        ...cvData,
        coverLetter,
        status: "pending",
      });

      return NextResponse.json(
        {
          success: true,
          message: "Application submitted successfully",
          application,
        },
        {
          status: 201,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );

    } catch (error) {
      // Clean up an uploaded CV if application creation fails
      try {
        const savedApplication = await Application.exists({
          cvFileId: cvData.cvFileId,
        });

        if (!savedApplication) {
          const bucket = await getCVBucket();
          await bucket.delete(cvData.cvFileId);
        }

      } catch (cleanupError) {
        console.error("CV cleanup failed:", cleanupError);
      }

      throw error;
    }

  } catch (error) {
    // Handle invalid CV files
    if (error instanceof CVValidationError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }

    // Handle duplicate applications from the unique index
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "You have already applied for this job",
        },
        { status: 409 }
      );
    }

    console.error("Create Application Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while submitting the application",
      },
      { status: 500 }
    );
  }
}
