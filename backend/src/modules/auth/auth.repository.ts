import { Types } from "mongoose";
import { UserModel, type Role, type UserDocument } from "./auth.model";

// ---------- Types ----------

/** A user as the rest of the app sees it: NO password, NO otp fields. */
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

/** Data the service hands to the repository to create a user. */
export interface CreateUserInput {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  role: Role;
  phone?: string | undefined;
  avatarUrl?: string | undefined;
}

export interface UserWithPasswordRecord extends UserRecord {
  passwordHash: string;
}

export interface UserResetStateRecord extends UserRecord {
  resetOtpHash: string | null;
  resetOtpExpiresAt: Date | null;
  resetOtpAttempts: number;
  resetOtpLastSentAt: Date | null;
  resetOtpVerified: boolean;
}

export interface SaveResetOtpInput {
  resetOtpHash: string;
  resetOtpExpiresAt: Date;
  resetOtpLastSentAt: Date;
}
/** The contract the service depends on (and tests mock). */
export interface AuthRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
  findByEmailWithPassword(
    email: string,
  ): Promise<UserWithPasswordRecord | null>;
  create(input: CreateUserInput): Promise<UserRecord>;
  incrementTokenVersion(id: string): Promise<void>;
  findResetStateByEmail(email: string): Promise<UserResetStateRecord | null>;
  saveResetOtp(userId: string, input: SaveResetOtpInput): Promise<void>;
  incrementResetOtpAttempts(userId: string): Promise<number>;
  markResetOtpVerified(userId: string): Promise<void>;
  completePasswordReset(userId: string, newPasswordHash: string): Promise<void>;
}

// ---------- Mapping ----------

type StoredUser = Pick<
  UserDocument,
  | "firstName"
  | "lastName"
  | "email"
  | "phone"
  | "avatarUrl"
  | "role"
  | "tokenVersion"
  | "createdAt"
  | "updatedAt"
> & { _id: Types.ObjectId };

type StoredUserWithPassword = StoredUser & { password: string };

type StoredUserWithResetState = StoredUser & {
  resetOtpHash?: string | null;
  resetOtpExpiresAt?: Date | null;
  resetOtpAttempts?: number;
  resetOtpLastSentAt?: Date | null;
  resetOtpVerified?: boolean;
};

function toUserRecord(doc: StoredUser): UserRecord {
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

// ---------- Mongoose implementation ----------

export class MongooseAuthRepository implements AuthRepository {
  public async findById(id: string): Promise<UserRecord | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }
    const doc = await UserModel.findById(id).lean<StoredUser | null>();
    return doc ? toUserRecord(doc) : null;
  }

  public async findByEmail(email: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ email }).lean<StoredUser | null>();
    return doc ? toUserRecord(doc) : null;
  }

  public async create(input: CreateUserInput): Promise<UserRecord> {
    const doc = await UserModel.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      password: input.passwordHash,
      role: input.role,
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
    });
    return toUserRecord(doc.toObject());
  }

  public async findByEmailWithPassword(
    email: string,
  ): Promise<UserWithPasswordRecord | null> {
    const doc = await UserModel.findOne({ email })
      .select("+password")
      .lean<StoredUserWithPassword | null>();
    if (!doc) {
      return null;
    }
    return {
      ...toUserRecord(doc),
      passwordHash: doc.password,
    };
  }

  public async incrementTokenVersion(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) {
      return;
    }
    await UserModel.updateOne({ _id: id }, { $inc: { tokenVersion: 1 } });
  }

  public async findResetStateByEmail(
    email: string,
  ): Promise<UserResetStateRecord | null> {
    const doc = await UserModel.findOne({ email })
      .select(
        "+resetOtpHash +resetOtpExpiresAt +resetOtpAttempts +resetOtpLastSentAt +resetOtpVerified",
      )
      .lean<StoredUserWithResetState | null>();

    if (!doc) {
      return null;
    }

    return {
      ...toUserRecord(doc),
      resetOtpHash: doc.resetOtpHash ?? null,
      resetOtpExpiresAt: doc.resetOtpExpiresAt ?? null,
      resetOtpAttempts: doc.resetOtpAttempts ?? 0,
      resetOtpLastSentAt: doc.resetOtpLastSentAt ?? null,
      resetOtpVerified: doc.resetOtpVerified ?? false,
    };
  }

  public async saveResetOtp(
    userId: string,
    input: SaveResetOtpInput,
  ): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          resetOtpHash: input.resetOtpHash,
          resetOtpExpiresAt: input.resetOtpExpiresAt,
          resetOtpAttempts: 0,
          resetOtpLastSentAt: input.resetOtpLastSentAt,
          resetOtpVerified: false,
        },
      },
    );
  }

  public async incrementResetOtpAttempts(userId: string): Promise<number> {
    const updated = await UserModel.findByIdAndUpdate(
      userId,
      { $inc: { resetOtpAttempts: 1 } },
      { new: true },
    )
      .select("+resetOtpAttempts")
      .lean<{ resetOtpAttempts?: number } | null>();

    return updated?.resetOtpAttempts ?? 0;
  }

  public async markResetOtpVerified(userId: string): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      { $set: { resetOtpVerified: true } },
    );
  }

  public async completePasswordReset(
    userId: string,
    newPasswordHash: string,
  ): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          password: newPasswordHash,
          resetOtpHash: null,
          resetOtpExpiresAt: null,
          resetOtpAttempts: 0,
          resetOtpLastSentAt: null,
          resetOtpVerified: false,
        },
        $inc: { tokenVersion: 1 },
      },
    );
  }
}

export const authRepository = new MongooseAuthRepository();
