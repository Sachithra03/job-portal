import { NextRequest, NextResponse } from "next/server";
import { buffer } from "node:stream/consumers";

import { connectDB } from "@/lib/db";
import { getCVBucket } from "@/lib/gridfs";

import Application from "@/models/Application";
import Job from "@/models/Job";
import User from "@/models/User";

import {
  AUTH_COOKIE_NAME,
  verifyAuthToken,
} from "@/lib/auth";

// Route parameters
interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

// Download CV
export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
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

    const { id } = await params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid application ID",
        },
        { status: 400 }
      );
    }

    await connectDB();

    //  Verify user account and role
    const user = await User.findOne({
      _id: auth.userId,
      role: auth.role,
    }).select("_id role");

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "User account is not authorized",
        },
        { status: 403 }
      );
    }

    //  Find application
    const application = await Application.findById(id)
      .select(
        "job candidate cvFileId cvFileName cvMimeType cvSize"
      )
      .lean();

    if (!application) {
      return NextResponse.json(
        {
          success: false,
          message: "Application not found",
        },
        { status: 404 }
      );
    }

    // Check download permission
    let isAuthorized = false;

    if (auth.role === "candidate") {
      isAuthorized =
        application.candidate.toString() === auth.userId;
    }

    if (auth.role === "company") {
      const ownedJob = await Job.exists({
        _id: application.job,
        company: auth.userId,
      });

      isAuthorized = Boolean(ownedJob);
    }

    if (!isAuthorized) {
      return NextResponse.json(
        {
          success: false,
          message: "Application not found",
        },
        { status: 404 }
      );
    }

    //  Get MongoDB GridFS bucket
    const bucket = await getCVBucket();

    //  Check whether the CV file exists
    const cvFile = await bucket.find({
      _id: application.cvFileId,
    }).next();

    if (!cvFile) {
      return NextResponse.json(
        {
          success: false,
          message: "CV file not found",
        },
        { status: 404 }
      );
    }

    //  Check stored file size
    const MAX_CV_SIZE = 5 * 1024 * 1024;

    if (cvFile.length > MAX_CV_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "Stored CV exceeds the allowed size",
        },
        { status: 500 }
      );
    }

    //  Retrieve actual PDF binary data
    const downloadStream = bucket.openDownloadStream(
      application.cvFileId
    );

    const pdfBuffer = await buffer(downloadStream);
    const pdfBytes = new Uint8Array(pdfBuffer);

    //  Sanitize filename for response headers
    const safeFileName = application.cvFileName
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 150) || "CV.pdf";

    //  Return downloadable PDF file and preview
    return new Response(pdfBytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",

        "Content-Disposition":
          `${request.nextUrl.searchParams.get("preview") === "true"
            ? "inline"
            : "attachment"}; filename="${safeFileName}"`,

        "Content-Length":
          pdfBytes.byteLength.toString(),

        "Cache-Control": "private, no-store",

        "X-Content-Type-Options": "nosniff",
      },
    });

  } catch (error) {
    console.error("Download CV Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong while downloading the CV",
      },
      { status: 500 }
    );
  }
}
