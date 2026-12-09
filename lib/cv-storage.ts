
import { Types } from "mongoose";
import { getCVBucket } from "@/lib/gridfs";

export class CVValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CVValidationError";
  }
}

const MAX_CV_SIZE = 5 * 1024 * 1024;

export async function saveCVToMongoDB(file: File) {
  if (!file || file.size === 0) {
    throw new CVValidationError("Please select a CV file");
  }

  if (file.size > MAX_CV_SIZE) {
    throw new CVValidationError("CV file must not exceed 5 MB");
  }

  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new CVValidationError("Only PDF CV files are allowed");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Validate actual PDF signature
  const signature = buffer.subarray(0, 5).toString("ascii");

  if (signature !== "%PDF-") {
    throw new CVValidationError("Invalid PDF file");
  }

  const bucket = await getCVBucket();

  const uploadStream = bucket.openUploadStream(file.name, {
    metadata: {
      contentType: "application/pdf",
    },
  });

  await new Promise<void>((resolve, reject) => {
    uploadStream.once("finish", resolve);
    uploadStream.once("error", reject);

    uploadStream.end(buffer);
  });

  return {
    cvFileId: uploadStream.id as Types.ObjectId,
    cvFileName: file.name,
    cvMimeType: "application/pdf",
    cvSize: file.size,
  };
}
