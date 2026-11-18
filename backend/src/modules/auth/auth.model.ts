import { Schema, model } from "mongoose";

export const ROLES = ["student", "admin"] as const;
export type Role = (typeof ROLES)[number];

export interface UserDocument {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string | undefined;
  avatarUrl?: string | undefined;
  role: Role;
  tokenVersion: number;
  //--------------------------------------------------
  resetOtpHash?: string | null | undefined;
  resetOtpExpiresAt?: Date | null | undefined;
  //--------------------------------------------------
  resetOtpAttempts: number;
  resetOtpLastSentAt?: Date | null | undefined;
  resetOtpVerified: boolean;
  //--------------------------------------------------
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true },
    avatarUrl: { type: String, trim: true },
    role: { type: String, enum: ROLES, default: "student", required: true },
    tokenVersion: { type: Number, default: 0, required: true },
    resetOtpHash: { type: String, default: null, select: false },
    resetOtpExpiresAt: { type: Date, default: null, select: false },
    resetOtpAttempts: { type: Number, default: 0, select: false },
    resetOtpLastSentAt: { type: Date, default: null, select: false },
    resetOtpVerified: { type: Boolean, default: false, select: false },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ email: 1 }, { unique: true });

export const UserModel = model<UserDocument>("User", userSchema);
