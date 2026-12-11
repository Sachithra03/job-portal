import mongoose, { Schema } from "mongoose";

//User roles
export type UserRole = "candidate" | "company";

//user data structure 
export interface IUser{
    name: string;
    email: string;
    password: string;
    role: UserRole;
    companyName?: string;
    phone?: string;
    location?: string;
    companyDescription?: string;
    companyWebsite?: string;
}

//User Schema
const userSchema = new Schema<IUser>(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
            select: false,
        },
        role: {
            type: String,
            enum: ["candidate", "company"],
            required: true,
        },
        companyName: {
            type: String,
            trim: true,
        },
        phone: {
            type: String,
            trim: true,
        },
        location: {
            type: String,
            trim: true,
        },
        companyDescription: {
            type: String,
            trim: true,
        },
        companyWebsite: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

//Create user model
const User = 
(mongoose.models.User as mongoose.Model<IUser>) || 
mongoose.model<IUser>("User", userSchema);

export default User;
