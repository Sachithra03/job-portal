import mongoose, { Schema, Types } from "mongoose";

//Job Types
export type JobType = 
    | "full-time"
    | "part-time"
    | "internship"
    | "contract";

//Job Status
export type JobStatus = "active" | "closed" | "deleted";

//Job data Structure
export interface IJob {
    title: string;
    description: string;
    company: Types.ObjectId;
    location: string;
    jobType: JobType;
    salaryMin?: number;
    salaryMax?: number;
    experienceLevel?: string;
    skills: string[];
    status: JobStatus;
}

//Job Schema
const jobSchema = new Schema<IJob>(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            required: true,
        },

        company: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        location: {
            type: String,
            required: true,
            trim: true,
        },

        jobType: {
            type: String,
            enum: ["full-time", "part-time", "internship", "contract"],
            required: true,
        },

        salaryMin: {
            type: Number,
            min: 0,
        },

        salaryMax: {
            type: Number,
            min: 0,
        },

        experienceLevel: {
            type: String,
        },

        skills: {
            type: [String],
            default: [],
        },

        status: {
            type: String,
            enum: ["active", "closed", "deleted"],
            default: "active",
        },
    },
    {
        timestamps: true
    }
);

//create job model
const Job = 
    (mongoose.models.Job as mongoose.Model<IJob>) ||
    mongoose.model<IJob>("Job", jobSchema);

export default Job;