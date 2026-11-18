import { Types } from "mongoose";
import { UserModel, type Role, type UserDocument } from "./auth.model";

export interface UserRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | undefined;
  avatarUrl?: string | undefined;
  role: Role;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthRepository {
  findById(id: string): Promise<UserRecord | null>;
}

type LeanUserBase = Omit<
  UserDocument,
  | "password"
  | "resetOtpHash"
  | "resetOtpExpiresAt"
  | "resetOtpAttempts"
  | "resetOtpLastSentAt"
  | "resetOtpVerified"
> & {
  _id: Types.ObjectId;
};

function toUserRecord(doc: LeanUserBase): UserRecord {
  return {
    id: doc._id.toString(),
    firstName: doc.firstName,
    lastName: doc.lastName,
    email: doc.email,
    ...(doc.phone !== undefined ? { phone: doc.phone } : {}),
    ...(doc.avatarUrl !== undefined ? { avatarUrl: doc.avatarUrl } : {}),
    role: doc.role,
    tokenVersion: doc.tokenVersion,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export class MongooseAuthRepository implements AuthRepository {
  public async findById(id: string): Promise<UserRecord | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    const doc = await UserModel.findById(id).lean<LeanUserBase | null>();
    return doc ? toUserRecord(doc) : null;
  }
}

export const authRepository = new MongooseAuthRepository();
