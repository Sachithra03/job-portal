
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";

export async function getCVBucket() {
  await connectDB();

  const db = mongoose.connection.db;

  if (!db) {
    throw new Error("MongoDB database connection not found");
  }

  const bucket = new mongoose.mongo.GridFSBucket(db, {
    bucketName: "cvs",
  });

  return bucket;
}
