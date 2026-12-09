
import mongoose, { Schema, Types } from "mongoose";

// Application status
export type ApplicationStatus =
    | "pending"
    | "reviewed"
    | "shortlisted"
    | "rejected";

// Application data structure
export interface IApplication {
    job: Types.ObjectId;
    candidate: Types.ObjectId;
    cvFileId: Types.ObjectId;
    cvFileName: string;
    cvMimeType: string;
    cvSize: number;
    coverLetter?: string;
    status: ApplicationStatus;
}

// Application Schema
const applicationSchema = new Schema<IApplication>(
    {
        job: {
            type: Schema.Types.ObjectId,
            ref: "Job",
            required: true,
        },

        candidate: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        cvFileId: {
            type: Schema.Types.ObjectId,
            required: true,
        },

        cvFileName: {
            type: String,
            required: true,
            trim: true,
        },

        cvMimeType: {
            type: String,
            required: true,
        },

        cvSize: {
            type: Number,
            required: true,
            min: 1,
        },

        coverLetter: {
            type: String,
            trim: true,
        },

        status: {
            type: String,
            enum: ["pending", "reviewed", "shortlisted", "rejected"],
            default: "pending",
        },
    },
    {
        timestamps: true,
    }
);

// Prevent duplicate applications
applicationSchema.index(
    { job: 1, candidate: 1 },
    { unique: true }
);

// Create Application Model
const Application =
    (mongoose.models.Application as mongoose.Model<IApplication>) ||
    mongoose.model<IApplication>("Application", applicationSchema);

export default Application;
