
import quizService from "../quiz.service";
import quizRepository from "../quiz.repository";
import type { CreateQuizDto } from "../quiz.dto";
import { Types } from "mongoose";

jest.mock("../quiz.repository", () => ({
    __esModule: true,
    default: {
        findActiveDiploma: jest.fn(),
        incrementDiplomaQuizzesCount: jest.fn(),
        create: jest.fn(),
        findOne: jest.fn(),
        findActiveById: jest.fn(),
        list: jest.fn(),
        updateById: jest.fn(),
        deleteById: jest.fn(),
        archiveById: jest.fn(),
        hasAttempts: jest.fn(),
        countQuestions: jest.fn(),
    },
}));

// =====================================
// TEST DATA HELPERS
// =====================================

const makeDiploma = () => ({
    _id: new Types.ObjectId(),
    title: "Backend Development",
    description: "Backend Diploma",
    imageUrl: "https://example.com/diploma.jpg",
    isActive: true,
    quizzesCount: 0,
});

const makeQuiz = (overrides: Record<string, any> = {}) => ({
    _id: new Types.ObjectId(),
    diplomaId: new Types.ObjectId(),
    title: "Node.js Basics",
    description: "Node.js fundamentals",
    imageUrl: "https://example.com/quiz.jpg",
    durationMinutes: 30,
    passingScorePercentage: 50,
    instructions: ["Read carefully"],
    isPublished: false,
    questionsCount: 0,
    category: "Backend",
    totalPoints: 0,
    isArchived: false,
    ...overrides,
});

describe("QuizService", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // =====================================
    // 1. CREATE QUIZ - 3 TESTS
    // =====================================

    describe("createQuiz", () => {
        it("should create a quiz successfully", async () => {
            const diploma = makeDiploma();

            const quizData: CreateQuizDto = {
                title: "Node.js Basics",
                description: "Node.js fundamentals",
                imageUrl: "https://example.com/quiz.jpg",
                durationMinutes: 30,
                passingScorePercentage: 50,
                instructions: [],
            };

            const createdQuiz = {
                ...quizData,
                diplomaId: diploma._id,
                isPublished: false,
                questionsCount: 0,
                totalPoints: 0,
                isArchived: false,
            };

            (quizRepository.findActiveDiploma as jest.Mock)
                .mockResolvedValue(diploma);

            (quizRepository.findOne as jest.Mock)
                .mockResolvedValue(null);

            (quizRepository.create as jest.Mock)
                .mockResolvedValue(createdQuiz);

            (quizRepository.incrementDiplomaQuizzesCount as jest.Mock)
                .mockResolvedValue({ modifiedCount: 1 });

            const result = await quizService.createQuiz(
                diploma._id.toString(),
                quizData,
            );

            expect(quizRepository.findActiveDiploma)
                .toHaveBeenCalledWith(diploma._id.toString());

            expect(quizRepository.findOne)
                .toHaveBeenCalledWith({
                    diplomaId: diploma._id,
                    title: quizData.title,
                    isArchived: false,
                });

            expect(quizRepository.create)
                .toHaveBeenCalledWith({
                    ...quizData,
                    diplomaId: diploma._id,
                });

            expect(quizRepository.incrementDiplomaQuizzesCount)
                .toHaveBeenCalledWith(diploma._id, 1);

            expect(result).toEqual(createdQuiz);
        });

        it("should throw NotFoundError if diploma is not found or inactive", async () => {
            const diplomaId = new Types.ObjectId();

            const quizData: CreateQuizDto = {
                title: "Node.js Basics",
                description: "Node.js fundamentals",
                imageUrl: "https://example.com/quiz.jpg",
                durationMinutes: 30,
                passingScorePercentage: 50,
                instructions: [],
            };

            (quizRepository.findActiveDiploma as jest.Mock)
                .mockResolvedValue(null);

            await expect(
                quizService.createQuiz(diplomaId.toString(), quizData),
            ).rejects.toMatchObject({
                statusCode: 404,
                code: "DIPLOMA_NOT_FOUND",
            });

            expect(quizRepository.create).not.toHaveBeenCalled();

            expect(quizRepository.incrementDiplomaQuizzesCount)
                .not.toHaveBeenCalled();
        });

        it("should throw ConflictError if quiz title already exists in the same diploma", async () => {
            const diploma = makeDiploma();

            const quizData: CreateQuizDto = {
                title: "Node.js Basics",
                description: "Node.js fundamentals",
                imageUrl: "https://example.com/quiz.jpg",
                durationMinutes: 30,
                passingScorePercentage: 50,
                instructions: [],
            };

            (quizRepository.findActiveDiploma as jest.Mock)
                .mockResolvedValue(diploma);

            (quizRepository.findOne as jest.Mock)
                .mockResolvedValue(makeQuiz());

            await expect(
                quizService.createQuiz(diploma._id.toString(), quizData),
            ).rejects.toMatchObject({
                statusCode: 409,
            });

            expect(quizRepository.create).not.toHaveBeenCalled();

            expect(quizRepository.incrementDiplomaQuizzesCount)
                .not.toHaveBeenCalled();
        });
    });

    // =====================================
    // 2. UPDATE QUIZ - 5 TESTS
    // =====================================

    describe("updateQuiz", () => {
        it("should update a quiz successfully", async () => {
            const existingQuiz = makeQuiz();

            const updateData = {
                title: "Advanced Node.js",
                description: "Updated description",
            };

            const updatedQuiz = {
                ...existingQuiz,
                ...updateData,
            };

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(existingQuiz);

            (quizRepository.findOne as jest.Mock)
                .mockResolvedValue(null);

            (quizRepository.updateById as jest.Mock)
                .mockResolvedValue(updatedQuiz);

            const result = await quizService.updateQuiz(
                existingQuiz._id.toString(),
                updateData,
            );

            expect(quizRepository.findActiveById)
                .toHaveBeenCalledWith(existingQuiz._id.toString());

            expect(quizRepository.findOne)
                .toHaveBeenCalledWith({
                    diplomaId: existingQuiz.diplomaId,
                    title: updateData.title,
                    isArchived: false,
                    _id: { $ne: existingQuiz._id },
                });

            expect(quizRepository.updateById)
                .toHaveBeenCalledWith(existingQuiz._id, updateData);

            expect(result).toEqual(updatedQuiz);
        });

        it("should throw NotFoundError if quiz is not found or archived", async () => {
            const quizId = new Types.ObjectId();

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(null);

            await expect(
                quizService.updateQuiz(quizId.toString(), {
                    description: "Updated description",
                }),
            ).rejects.toMatchObject({
                statusCode: 404,
                code: "QUIZ_NOT_FOUND",
            });

            expect(quizRepository.updateById).not.toHaveBeenCalled();
            expect(quizRepository.findOne).not.toHaveBeenCalled();
        });

        it("should throw ConflictError if the new title already exists", async () => {
            const existingQuiz = makeQuiz();

            const updateData = {
                title: "Another Quiz",
            };

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(existingQuiz);

            (quizRepository.findOne as jest.Mock)
                .mockResolvedValue(makeQuiz({
                    title: "Another Quiz",
                }));

            await expect(
                quizService.updateQuiz(
                    existingQuiz._id.toString(),
                    updateData,
                ),
            ).rejects.toMatchObject({
                statusCode: 409,
            });

            expect(quizRepository.updateById).not.toHaveBeenCalled();
        });

        it("should throw NotFoundError if update operation returns null", async () => {
            const existingQuiz = makeQuiz();

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(existingQuiz);

            (quizRepository.updateById as jest.Mock)
                .mockResolvedValue(null);

            await expect(
                quizService.updateQuiz(existingQuiz._id.toString(), {
                    description: "Updated description",
                }),
            ).rejects.toMatchObject({
                statusCode: 404,
                code: "QUIZ_NOT_FOUND",
            });
        });

        it("should update description without checking duplicate title", async () => {
            const existingQuiz = makeQuiz();

            const updateData = {
                description: "New description",
            };

            const updatedQuiz = {
                ...existingQuiz,
                ...updateData,
            };

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(existingQuiz);

            (quizRepository.updateById as jest.Mock)
                .mockResolvedValue(updatedQuiz);

            const result = await quizService.updateQuiz(
                existingQuiz._id.toString(),
                updateData,
            );

            expect(quizRepository.findOne).not.toHaveBeenCalled();

            expect(quizRepository.updateById)
                .toHaveBeenCalledWith(existingQuiz._id, updateData);

            expect(result).toEqual(updatedQuiz);
        });
    });

    // =====================================
    // 3. DELETE / ARCHIVE QUIZ - 3 TESTS
    // =====================================

    describe("deleteQuiz", () => {
        it("should delete a quiz successfully if it has no attempts", async () => {
            const existingQuiz = makeQuiz();

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(existingQuiz);

            (quizRepository.hasAttempts as jest.Mock)
                .mockResolvedValue(false);

            (quizRepository.deleteById as jest.Mock)
                .mockResolvedValue({ deletedCount: 1 });

            (quizRepository.incrementDiplomaQuizzesCount as jest.Mock)
                .mockResolvedValue({ modifiedCount: 1 });

            const result = await quizService.deleteQuiz(
                existingQuiz._id.toString(),
            );

            expect(quizRepository.hasAttempts)
                .toHaveBeenCalledWith(existingQuiz._id);

            expect(quizRepository.deleteById)
                .toHaveBeenCalledWith(existingQuiz._id);

            expect(quizRepository.incrementDiplomaQuizzesCount)
                .toHaveBeenCalledWith(existingQuiz.diplomaId, -1);

            expect(result).toEqual({
                message: "Quiz deleted successfully",
                action: "deleted",
            });
        });

        it("should archive a quiz if it has attempts", async () => {
            const existingQuiz = makeQuiz();

            const archivedQuiz = {
                ...existingQuiz,
                isArchived: true,
                isPublished: false,
            };

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(existingQuiz);

            (quizRepository.hasAttempts as jest.Mock)
                .mockResolvedValue(true);

            (quizRepository.archiveById as jest.Mock)
                .mockResolvedValue(archivedQuiz);

            (quizRepository.incrementDiplomaQuizzesCount as jest.Mock)
                .mockResolvedValue({ modifiedCount: 1 });

            const result = await quizService.deleteQuiz(
                existingQuiz._id.toString(),
            );

            expect(quizRepository.archiveById)
                .toHaveBeenCalledWith(existingQuiz._id);

            expect(quizRepository.deleteById)
                .not.toHaveBeenCalled();

            expect(quizRepository.incrementDiplomaQuizzesCount)
                .toHaveBeenCalledWith(existingQuiz.diplomaId, -1);

            expect(result).toEqual({
                message: "Quiz archived successfully",
                action: "archived",
                quiz: archivedQuiz,
            });
        });

        it("should throw NotFoundError if quiz is not found or already archived", async () => {
            const quizId = new Types.ObjectId();

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(null);

            await expect(
                quizService.deleteQuiz(quizId.toString()),
            ).rejects.toMatchObject({
                statusCode: 404,
                code: "QUIZ_NOT_FOUND",
            });

            expect(quizRepository.hasAttempts).not.toHaveBeenCalled();
            expect(quizRepository.deleteById).not.toHaveBeenCalled();
            expect(quizRepository.archiveById).not.toHaveBeenCalled();

            expect(quizRepository.incrementDiplomaQuizzesCount)
                .not.toHaveBeenCalled();
        });
    });

    // =====================================
    // 4. PUBLISH RULES - 3 TESTS
    // =====================================

    describe("publishQuiz", () => {
        it("should publish a quiz if it has at least one question and valid duration", async () => {
            const existingQuiz = makeQuiz({
                isPublished: false,
                durationMinutes: 30,
            });

            const publishedQuiz = {
                ...existingQuiz,
                isPublished: true,
            };

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(existingQuiz);

            (quizRepository.countQuestions as jest.Mock)
                .mockResolvedValue(1);

            (quizRepository.updateById as jest.Mock)
                .mockResolvedValue(publishedQuiz);

            const result = await quizService.updateQuiz(
                existingQuiz._id.toString(),
                {
                    isPublished: true,
                },
            );

            expect(quizRepository.countQuestions)
                .toHaveBeenCalledWith(existingQuiz._id);

            expect(quizRepository.updateById)
                .toHaveBeenCalledWith(existingQuiz._id, {
                    isPublished: true,
                });

            expect(result).toEqual(publishedQuiz);
        });

        it("should throw BadRequestError if quiz has no questions", async () => {
            const existingQuiz = makeQuiz({
                isPublished: false,
            });

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(existingQuiz);

            (quizRepository.countQuestions as jest.Mock)
                .mockResolvedValue(0);

            await expect(
                quizService.updateQuiz(
                    existingQuiz._id.toString(),
                    {
                        isPublished: true,
                    },
                ),
            ).rejects.toMatchObject({
                statusCode: 400,
            });

            expect(quizRepository.updateById).not.toHaveBeenCalled();
        });

        it("should throw BadRequestError if quiz duration is less than one minute", async () => {
            const existingQuiz = makeQuiz({
                isPublished: false,
                durationMinutes: 0,
            });

            (quizRepository.findActiveById as jest.Mock)
                .mockResolvedValue(existingQuiz);

            (quizRepository.countQuestions as jest.Mock)
                .mockResolvedValue(1);

            await expect(
                quizService.updateQuiz(
                    existingQuiz._id.toString(),
                    {
                        isPublished: true,
                    },
                ),
            ).rejects.toMatchObject({
                statusCode: 400,
            });

            expect(quizRepository.updateById).not.toHaveBeenCalled();
        });
    });

    // =====================================
    // 5. STUDENT QUIZ CATALOG - 3 TESTS
    // =====================================

    describe("getStudentQuizCatalog", () => {
        it("should return published quizzes with pagination", async () => {
            const diploma = makeDiploma();

            const items = [
                makeQuiz({
                    diplomaId: diploma._id,
                    isPublished: true,
                }),
                makeQuiz({
                    diplomaId: diploma._id,
                    isPublished: true,
                }),
            ];

            (quizRepository.findActiveDiploma as jest.Mock)
                .mockResolvedValue(diploma);

            (quizRepository.list as jest.Mock)
                .mockResolvedValue({
                    items,
                    total: 12,
                });

            const result = await quizService.getStudentQuizCatalog(
                diploma._id.toString(),
                {
                    page: 2,
                    limit: 5,
                },
            );

            expect(quizRepository.list).toHaveBeenCalledWith(
                {
                    diplomaId: diploma._id,
                    category: undefined,
                    search: undefined,
                    publishedOnly: true,
                },
                5,
                5,
            );

            expect(result.items).toEqual(items);

            expect(result.meta).toEqual({
                page: 2,
                limit: 5,
                total: 12,
                totalPages: 3,
            });
        });

        it("should throw NotFoundError if diploma is inactive or not found", async () => {
            const diplomaId = new Types.ObjectId();

            (quizRepository.findActiveDiploma as jest.Mock)
                .mockResolvedValue(null);

            await expect(
                quizService.getStudentQuizCatalog(
                    diplomaId.toString(),
                    {
                        page: 1,
                        limit: 10,
                    },
                ),
            ).rejects.toMatchObject({
                statusCode: 404,
                code: "DIPLOMA_NOT_FOUND",
            });

            expect(quizRepository.list).not.toHaveBeenCalled();
        });

        it("should pass category and search filters to repository", async () => {
            const diploma = makeDiploma();

            (quizRepository.findActiveDiploma as jest.Mock)
                .mockResolvedValue(diploma);

            (quizRepository.list as jest.Mock)
                .mockResolvedValue({
                    items: [],
                    total: 0,
                });

            const result = await quizService.getStudentQuizCatalog(
                diploma._id.toString(),
                {
                    page: 1,
                    limit: 10,
                    category: "Backend",
                    search: "Node",
                },
            );

            expect(quizRepository.list).toHaveBeenCalledWith(
                {
                    diplomaId: diploma._id,
                    category: "Backend",
                    search: "Node",
                    publishedOnly: true,
                },
                0,
                10,
            );

            expect(result.items).toEqual([]);
            expect(result.meta.total).toBe(0);
        });
    });

    // =====================================
    // 6. QUIZ INSTRUCTIONS - 2 TESTS
    // =====================================

    describe("getQuizInstructions", () => {
        it("should return quiz instructions for a published quiz", async () => {
            const quiz = makeQuiz({
                isPublished: true,
                questionsCount: 10,
                totalPoints: 50,
            });

            (quizRepository.findOne as jest.Mock)
                .mockResolvedValue(quiz);

            const result = await quizService.getQuizInstructions(
                quiz._id.toString(),
            );

            expect(quizRepository.findOne).toHaveBeenCalledWith({
                _id: quiz._id.toString(),
                isArchived: false,
                isPublished: true,
            });

            expect(result).toEqual({
                quizId: quiz._id,
                title: quiz.title,
                description: quiz.description,
                imageUrl: quiz.imageUrl,
                category: quiz.category,
                durationMinutes: quiz.durationMinutes,
                passingScorePercentage: quiz.passingScorePercentage,
                instructions: quiz.instructions,
                questionsCount: quiz.questionsCount,
                totalPoints: quiz.totalPoints,
            });
        });

        it("should throw NotFoundError if quiz is unpublished or archived", async () => {
            const quizId = new Types.ObjectId();

            (quizRepository.findOne as jest.Mock)
                .mockResolvedValue(null);

            await expect(
                quizService.getQuizInstructions(quizId.toString()),
            ).rejects.toMatchObject({
                statusCode: 404,
                code: "QUIZ_NOT_FOUND",
            });
        });
    });
});
