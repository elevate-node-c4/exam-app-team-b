import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
  ConflictError,
  UnauthorizedError,
  BadRequestError,
  TooManyRequestsError,
} from "../../common/errors/app-error";
import type { LoginBodyDto, RegisterBodyDto } from "./auth.dto";
import type {
  AuthRepository,
  UserRecord,
  UserResetStateRecord,
} from "./auth.repository";
import { AuthService } from "./auth.service";
import type { EmailSender } from "../../common/utils/email-sender";
import crypto from "node:crypto";

// env.ts calls process.exit on bad env, so tests give it fake values.
jest.mock("../../config/env", () => ({
  env: {
    JWT_SECRET: "test-secret-test-secret-test-secret-1234",
    JWT_EXPIRES_IN: "1d",
    NODE_ENV: "test",
    OTP_EXPIRES_MINUTES: 10,
    OTP_RESEND_COOLDOWN_SECONDS: 60,
  },
}));

// Never run real bcrypt in unit tests: slow and not what we are testing.
jest.mock("bcrypt");
const mockedHash = bcrypt.hash as unknown as jest.Mock;
const mockedCompare = bcrypt.compare as unknown as jest.Mock;

function makeUser(overrides: Partial<UserRecord> = {}): UserRecord {
  return {
    id: "665f1c2e8b1e4a0012345678",
    firstName: "Momen",
    lastName: "Samy",
    email: "momen@example.com",
    role: "student",
    tokenVersion: 0,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

function makeRepository(): jest.Mocked<AuthRepository> {
  return {
    findById: jest.fn(),
    findByEmail: jest.fn(),
    create: jest.fn(),
    findByEmailWithPassword: jest.fn(),
    incrementTokenVersion: jest.fn(),
    findResetStateByEmail: jest.fn(),
    saveResetOtp: jest.fn(),
    incrementResetOtpAttempts: jest.fn(),
    markResetOtpVerified: jest.fn(),
    completePasswordReset: jest.fn(),
  };
}

const validInput: RegisterBodyDto = {
  firstName: "Momen",
  lastName: "Samy",
  email: "momen@example.com",
  password: "Passw0rd1",
  confirmPassword: "Passw0rd1",
};

describe("AuthService.register", () => {
  let repository: jest.Mocked<AuthRepository>;
  let service: AuthService;

  beforeEach(() => {
    repository = makeRepository();
    service = new AuthService(repository);
    mockedHash.mockResolvedValue("hashed-password");
  });

  it("rejects a duplicate email with 409 and never hashes", async () => {
    repository.findByEmail.mockResolvedValue(makeUser());

    await expect(service.register(validInput)).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect(mockedHash).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("maps a duplicate-key race (E11000) to 409", async () => {
    repository.findByEmail.mockResolvedValue(null);
    repository.create.mockRejectedValue({ code: 11000 });

    await expect(service.register(validInput)).rejects.toBeInstanceOf(
      ConflictError,
    );
  });

  it("rethrows unknown repository errors untouched", async () => {
    const boom = new Error("db down");
    repository.findByEmail.mockResolvedValue(null);
    repository.create.mockRejectedValue(boom);

    await expect(service.register(validInput)).rejects.toBe(boom);
  });

  it("hashes with async bcrypt and never stores the plain password", async () => {
    repository.findByEmail.mockResolvedValue(null);
    repository.create.mockResolvedValue(makeUser());

    await service.register(validInput);

    expect(mockedHash).toHaveBeenCalledWith("Passw0rd1", expect.any(Number));
    const saved = repository.create.mock.calls[0]?.[0];
    expect(saved?.passwordHash).toBe("hashed-password");
    expect(JSON.stringify(saved)).not.toContain("Passw0rd1");
  });

  it("always creates a student, even if the client sent a role", async () => {
    repository.findByEmail.mockResolvedValue(null);
    repository.create.mockResolvedValue(makeUser());
    const hostile = { ...validInput, role: "admin" } as RegisterBodyDto;

    await service.register(hostile);

    expect(repository.create.mock.calls[0]?.[0].role).toBe("student");
  });

  it("returns a sanitized user and a JWT with sub, role, tokenVersion", async () => {
    repository.findByEmail.mockResolvedValue(null);
    repository.create.mockResolvedValue(makeUser());

    const result = await service.register(validInput);

    const payload = jwt.decode(result.accessToken) as jwt.JwtPayload;
    expect(payload.sub).toBe("665f1c2e8b1e4a0012345678");
    expect(payload.role).toBe("student");
    expect(payload.tokenVersion).toBe(0);

    const keys = Object.keys(result.user);
    expect(keys).not.toContain("password");
    expect(keys).not.toContain("tokenVersion");
    expect(result.user.email).toBe("momen@example.com");
  });
});

describe("AuthService.login", () => {
  let repository: jest.Mocked<AuthRepository>;
  let service: AuthService;

  const credentials: LoginBodyDto = {
    email: "momen@example.com",
    password: "Passw0rd1",
  };

  beforeEach(() => {
    repository = makeRepository();
    service = new AuthService(repository);
  });

  it("rejects an unknown email with 401 and still runs bcrypt.compare", async () => {
    repository.findByEmailWithPassword.mockResolvedValue(null);
    mockedCompare.mockResolvedValue(false);

    await expect(service.login(credentials)).rejects.toMatchObject({
      statusCode: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    });
    expect(mockedCompare).toHaveBeenCalledTimes(1);
  });

  it("rejects a wrong password with the exact same 401 error", async () => {
    repository.findByEmailWithPassword.mockResolvedValue({
      ...makeUser(),
      passwordHash: "stored-hash",
    });
    mockedCompare.mockResolvedValue(false);

    await expect(service.login(credentials)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
    await expect(service.login(credentials)).rejects.toMatchObject({
      statusCode: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid email or password",
    });
  });

  it("returns a JWT with current tokenVersion and a sanitized user", async () => {
    repository.findByEmailWithPassword.mockResolvedValue({
      ...makeUser({ tokenVersion: 3 }),
      passwordHash: "stored-hash",
    });
    mockedCompare.mockResolvedValue(true);

    const result = await service.login(credentials);

    const payload = jwt.decode(result.accessToken) as jwt.JwtPayload;
    expect(payload.sub).toBe("665f1c2e8b1e4a0012345678");
    expect(payload.role).toBe("student");
    expect(payload.tokenVersion).toBe(3);

    const keys = Object.keys(result.user);
    expect(keys).not.toContain("password");
    expect(keys).not.toContain("passwordHash");
    expect(keys).not.toContain("tokenVersion");
  });
});

describe("AuthService.getMe & logout", () => {
  let repository: jest.Mocked<AuthRepository>;
  let service: AuthService;

  beforeEach(() => {
    repository = makeRepository();
    service = new AuthService(repository);
  });

  it("getMe returns a sanitized user DTO", async () => {
    repository.findById.mockResolvedValue(makeUser());

    const user = await service.getMe("665f1c2e8b1e4a0012345678");

    expect(user.email).toBe("momen@example.com");
    expect(Object.keys(user)).not.toContain("tokenVersion");
  });

  it("getMe throws 401 if the user no longer exists", async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.getMe("missing-id")).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it("logout increments tokenVersion once for the user", async () => {
    repository.incrementTokenVersion.mockResolvedValue();

    await service.logout("665f1c2e8b1e4a0012345678");

    expect(repository.incrementTokenVersion).toHaveBeenCalledTimes(1);
    expect(repository.incrementTokenVersion).toHaveBeenCalledWith(
      "665f1c2e8b1e4a0012345678",
    );
  });
});

function makeEmailSender(): jest.Mocked<EmailSender> {
  return {
    sendPasswordResetOtp: jest.fn(),
  };
}

function makeResetUser(
  overrides: Partial<UserResetStateRecord> = {},
): UserResetStateRecord {
  return {
    ...makeUser(),
    resetOtpHash: null,
    resetOtpExpiresAt: null,
    resetOtpAttempts: 0,
    resetOtpLastSentAt: null,
    resetOtpVerified: false,
    ...overrides,
  };
}

describe("AuthService.forgotPassword", () => {
  let repository: jest.Mocked<AuthRepository>;
  let emailSender: jest.Mocked<EmailSender>;
  let service: AuthService;

  beforeEach(() => {
    repository = makeRepository();
    emailSender = makeEmailSender();
    service = new AuthService(repository, emailSender);
  });

  it("returns generic 200 message for unknown email without saving or emailing", async () => {
    repository.findResetStateByEmail.mockResolvedValue(null);

    const result = await service.forgotPassword({
      email: "nobody@example.com",
    });

    expect(result.message).toMatch(/reset code has been sent/i);
    expect(repository.saveResetOtp).not.toHaveBeenCalled();
    expect(emailSender.sendPasswordResetOtp).not.toHaveBeenCalled();
  });

  it("skips resending silently while resend cooldown is active", async () => {
    repository.findResetStateByEmail.mockResolvedValue(
      makeResetUser({ resetOtpLastSentAt: new Date(Date.now() - 10_000) }),
    );

    const result = await service.forgotPassword({
      email: "momen@example.com",
    });

    expect(result.message).toMatch(/reset code has been sent/i);
    expect(repository.saveResetOtp).not.toHaveBeenCalled();
    expect(emailSender.sendPasswordResetOtp).not.toHaveBeenCalled();
  });

  it("generates a 6-digit OTP, stores only its SHA-256 hash, and sends email", async () => {
    repository.findResetStateByEmail.mockResolvedValue(makeResetUser());
    repository.saveResetOtp.mockResolvedValue();
    emailSender.sendPasswordResetOtp.mockResolvedValue();

    const result = await service.forgotPassword({
      email: "momen@example.com",
    });

    expect(result.message).toMatch(/reset code has been sent/i);
    expect(emailSender.sendPasswordResetOtp).toHaveBeenCalledTimes(1);

    const sent = emailSender.sendPasswordResetOtp.mock.calls[0]?.[0];
    expect(sent?.otp).toMatch(/^\d{6}$/);
    expect(sent?.expiresInMinutes).toBe(10);

    const saved = repository.saveResetOtp.mock.calls[0]?.[1];
    expect(saved?.resetOtpHash).toMatch(/^[a-f0-9]{64}$/);
    expect(saved?.resetOtpHash).not.toBe(sent?.otp);
  });
});

describe("AuthService.verifyResetCode", () => {
  let repository: jest.Mocked<AuthRepository>;
  let service: AuthService;

  const validOtp = "123456";
  const validOtpHash = crypto
    .createHash("sha256")
    .update(validOtp)
    .digest("hex");

  beforeEach(() => {
    repository = makeRepository();
    service = new AuthService(repository);
  });

  it("rejects unknown email or missing OTP with 400 INVALID_OR_EXPIRED_OTP", async () => {
    repository.findResetStateByEmail.mockResolvedValue(null);

    await expect(
      service.verifyResetCode({ email: "nobody@example.com", otp: validOtp }),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_OR_EXPIRED_OTP",
    });
  });

  it("rejects an expired OTP with 400 INVALID_OR_EXPIRED_OTP", async () => {
    repository.findResetStateByEmail.mockResolvedValue(
      makeResetUser({
        resetOtpHash: validOtpHash,
        resetOtpExpiresAt: new Date(Date.now() - 1000),
      }),
    );

    await expect(
      service.verifyResetCode({ email: "momen@example.com", otp: validOtp }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  it("rejects with 429 TOO_MANY_ATTEMPTS when already locked out", async () => {
    repository.findResetStateByEmail.mockResolvedValue(
      makeResetUser({
        resetOtpHash: validOtpHash,
        resetOtpExpiresAt: new Date(Date.now() + 60_000),
        resetOtpAttempts: 5,
      }),
    );

    await expect(
      service.verifyResetCode({ email: "momen@example.com", otp: validOtp }),
    ).rejects.toBeInstanceOf(TooManyRequestsError);
    expect(repository.incrementResetOtpAttempts).not.toHaveBeenCalled();
  });

  it("increments attempts and throws 400 on a wrong OTP", async () => {
    repository.findResetStateByEmail.mockResolvedValue(
      makeResetUser({
        resetOtpHash: validOtpHash,
        resetOtpExpiresAt: new Date(Date.now() + 60_000),
        resetOtpAttempts: 1,
      }),
    );
    repository.incrementResetOtpAttempts.mockResolvedValue(2);

    await expect(
      service.verifyResetCode({ email: "momen@example.com", otp: "000000" }),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_OR_EXPIRED_OTP",
    });
    expect(repository.incrementResetOtpAttempts).toHaveBeenCalledTimes(1);
    expect(repository.markResetOtpVerified).not.toHaveBeenCalled();
  });

  it("marks resetOtpVerified=true and returns 200 message on valid OTP", async () => {
    repository.findResetStateByEmail.mockResolvedValue(
      makeResetUser({
        resetOtpHash: validOtpHash,
        resetOtpExpiresAt: new Date(Date.now() + 60_000),
        resetOtpAttempts: 0,
      }),
    );
    repository.markResetOtpVerified.mockResolvedValue();

    const result = await service.verifyResetCode({
      email: "momen@example.com",
      otp: validOtp,
    });

    expect(result).toEqual({ message: "Reset code verified" });
    expect(repository.markResetOtpVerified).toHaveBeenCalledWith(
      "665f1c2e8b1e4a0012345678",
    );
  });
});

describe("AuthService.resetPassword", () => {
  let repository: jest.Mocked<AuthRepository>;
  let service: AuthService;

  const validResetInput = {
    email: "momen@example.com",
    newPassword: "NewPass123",
    confirmPassword: "NewPass123",
  };

  beforeEach(() => {
    repository = makeRepository();
    service = new AuthService(repository);
    mockedHash.mockResolvedValue("new-hashed-password");
  });

  it("rejects with 400 RESET_NOT_VERIFIED when OTP was never verified", async () => {
    repository.findResetStateByEmail.mockResolvedValue(
      makeResetUser({
        resetOtpVerified: false,
        resetOtpExpiresAt: new Date(Date.now() + 60_000),
      }),
    );

    await expect(service.resetPassword(validResetInput)).rejects.toMatchObject({
      statusCode: 400,
      code: "RESET_NOT_VERIFIED",
    });
    expect(mockedHash).not.toHaveBeenCalled();
    expect(repository.completePasswordReset).not.toHaveBeenCalled();
  });

  it("rejects with 400 RESET_NOT_VERIFIED when verified window has expired", async () => {
    repository.findResetStateByEmail.mockResolvedValue(
      makeResetUser({
        resetOtpVerified: true,
        resetOtpExpiresAt: new Date(Date.now() - 1000),
      }),
    );

    await expect(service.resetPassword(validResetInput)).rejects.toBeInstanceOf(
      BadRequestError,
    );
    expect(mockedHash).not.toHaveBeenCalled();
  });

  it("hashes new password and calls completePasswordReset atomically", async () => {
    repository.findResetStateByEmail.mockResolvedValue(
      makeResetUser({
        resetOtpVerified: true,
        resetOtpExpiresAt: new Date(Date.now() + 60_000),
      }),
    );
    repository.completePasswordReset.mockResolvedValue();

    const result = await service.resetPassword(validResetInput);

    expect(result).toEqual({ message: "Password reset successfully" });
    expect(mockedHash).toHaveBeenCalledWith("NewPass123", expect.any(Number));
    expect(repository.completePasswordReset).toHaveBeenCalledWith(
      "665f1c2e8b1e4a0012345678",
      "new-hashed-password",
    );
  });
});
