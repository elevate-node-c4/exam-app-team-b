import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import {
  BadRequestError,
  ConflictError,
  TooManyRequestsError,
  UnauthorizedError,
} from "../../common/errors/app-error";
import { env } from "../../config/env";
import {
  ForgotPasswordBodyDto,
  ResetPasswordBodyDto,
  toUserResponseDto,
  VerifyResetCodeBodyDto,
  type AuthSuccessDto,
  type LoginBodyDto,
  type RegisterBodyDto,
  type UserResponseDto,
} from "./auth.dto";
import {
  authRepository,
  type AuthRepository,
  type UserRecord,
} from "./auth.repository";
import crypto from "node:crypto";
import {
  emailSender as defaultEmailSender,
  type EmailSender,
} from "../../common/utils/email-sender";

const BCRYPT_SALT = 10;
const EMAIL_TAKEN_MESSAGE = "An account with this email already exists";

const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password";
const DUMMY_PASSWORD_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8d2P0J8r9r3S6m3xX7dY6n4p5q6r7S";

const FORGOT_PASSWORD_MESSAGE =
  "If an account with that email exists, a reset code has been sent.";

const MAX_OTP_ATTEMPTS = 5;
const INVALID_OTP_MESSAGE = "Invalid or expired reset code";
const TOO_MANY_OTP_ATTEMPTS_MESSAGE =
  "Too many failed attempts. Please request a new reset code.";

const RESET_NOT_VERIFIED_MESSAGE =
  "Reset session is invalid or expired. Please request a new reset code.";

function isDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    err.code === 11000
  );
}

function generateSixDigitOtp(): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.randomInt(100000, 1000000, (err, value) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(String(value));
    });
  });
}

function hashOtp(otp: string): string {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

function hashesMatch(expectedHex: string, actualHex: string): boolean {
  const expectedBuf = Buffer.from(expectedHex, "hex");
  const actualBuf = Buffer.from(actualHex, "hex");
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly emailSender: EmailSender = defaultEmailSender,
  ) {}

  public async register(input: RegisterBodyDto): Promise<AuthSuccessDto> {
    const existing = await this.repository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError(EMAIL_TAKEN_MESSAGE, "EMAIL_ALREADY_EXISTS");
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT);

    let user: UserRecord;

    try {
      user = await this.repository.create({
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        passwordHash,
        role: "student",
        phone: input.phone,
        avatarUrl: input.avatarUrl,
      });
    } catch (err: unknown) {
      if (isDuplicateKeyError(err)) {
        throw new ConflictError(EMAIL_TAKEN_MESSAGE, "EMAIL_ALREADY_EXISTS");
      }
      throw err;
    }

    return {
      accessToken: this.signAccessToken(user),
      user: toUserResponseDto(user),
    };
  }

  private signAccessToken(user: UserRecord): string {
    return jwt.sign(
      { sub: user.id, role: user.role, tokenVersion: user.tokenVersion },
      env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
      },
    );
  }

  public async login(input: LoginBodyDto): Promise<AuthSuccessDto> {
    const user = await this.repository.findByEmailWithPassword(input.email);

    const hashToCompare = user ? user.passwordHash : DUMMY_PASSWORD_HASH;
    const isPasswordValid = await bcrypt.compare(input.password, hashToCompare);

    if (!user || !isPasswordValid) {
      throw new UnauthorizedError(
        INVALID_CREDENTIALS_MESSAGE,
        "INVALID_CREDENTIALS",
      );
    }

    return {
      accessToken: this.signAccessToken(user),
      user: toUserResponseDto(user),
    };
  }

  public async getMe(userId: string): Promise<UserResponseDto> {
    const user = await this.repository.findById(userId);
    if (!user) {
      throw new UnauthorizedError("User no longer exists", "UNAUTHORIZED");
    }
    return toUserResponseDto(user);
  }

  public async logout(userId: string): Promise<void> {
    await this.repository.incrementTokenVersion(userId);
  }

  public async forgotPassword(
    input: ForgotPasswordBodyDto,
  ): Promise<{ message: string }> {
    const user = await this.repository.findResetStateByEmail(input.email);
    if (!user) {
      return { message: FORGOT_PASSWORD_MESSAGE };
    }

    const now = new Date();
    const cooldownMs = env.OTP_RESEND_COOLDOWN_SECONDS * 1000;
    if (
      user.resetOtpLastSentAt &&
      now.getTime() - user.resetOtpLastSentAt.getTime() < cooldownMs
    ) {
      return { message: FORGOT_PASSWORD_MESSAGE };
    }

    const otp = await generateSixDigitOtp();
    const resetOtpHash = hashOtp(otp);
    const resetOtpExpiresAt = new Date(
      now.getTime() + env.OTP_EXPIRES_MINUTES * 60 * 1000,
    );

    await this.repository.saveResetOtp(user.id, {
      resetOtpHash,
      resetOtpExpiresAt,
      resetOtpLastSentAt: now,
    });

    await this.emailSender.sendPasswordResetOtp({
      to: user.email,
      firstName: user.firstName,
      otp,
      expiresInMinutes: env.OTP_EXPIRES_MINUTES,
    });

    return { message: FORGOT_PASSWORD_MESSAGE };
  }

  public async verifyResetCode(
    input: VerifyResetCodeBodyDto,
  ): Promise<{ message: string }> {
    const user = await this.repository.findResetStateByEmail(input.email);

    if (
      !user ||
      !user.resetOtpHash ||
      !user.resetOtpExpiresAt ||
      user.resetOtpExpiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestError(INVALID_OTP_MESSAGE, "INVALID_OR_EXPIRED_OTP");
    }

    if (user.resetOtpAttempts >= MAX_OTP_ATTEMPTS) {
      throw new TooManyRequestsError(
        TOO_MANY_OTP_ATTEMPTS_MESSAGE,
        "TOO_MANY_ATTEMPTS",
      );
    }

    const candidateHash = hashOtp(input.otp);
    if (!hashesMatch(user.resetOtpHash, candidateHash)) {
      const nextAttempts = await this.repository.incrementResetOtpAttempts(
        user.id,
      );
      if (nextAttempts >= MAX_OTP_ATTEMPTS) {
        throw new TooManyRequestsError(
          TOO_MANY_OTP_ATTEMPTS_MESSAGE,
          "TOO_MANY_ATTEMPTS",
        );
      }
      throw new BadRequestError(INVALID_OTP_MESSAGE, "INVALID_OR_EXPIRED_OTP");
    }

    await this.repository.markResetOtpVerified(user.id);
    return { message: "Reset code verified" };
  }

  public async resetPassword(
    input: ResetPasswordBodyDto,
  ): Promise<{ message: string }> {
    const user = await this.repository.findResetStateByEmail(input.email);

    if (
      !user ||
      !user.resetOtpVerified ||
      !user.resetOtpExpiresAt ||
      user.resetOtpExpiresAt.getTime() <= Date.now()
    ) {
      throw new BadRequestError(
        RESET_NOT_VERIFIED_MESSAGE,
        "RESET_NOT_VERIFIED",
      );
    }

    const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_SALT);
    await this.repository.completePasswordReset(user.id, passwordHash);

    return { message: "Password reset successfully" };
  }
}

export const authService = new AuthService(authRepository);
