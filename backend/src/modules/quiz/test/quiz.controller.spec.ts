
import { Request, Response, NextFunction } from "express";
import quizController from "../quiz.controller";
import quizService from "../quiz.service";
import { BadRequestError } from "../../../common/errors/app-error";

jest.mock("../quiz.service");

describe("QuizController", () => {
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: jest.Mock;

    beforeEach(() => {
        jest.clearAllMocks();

        req = {
            params: {},
            body: {},
            query: {},
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
        };

        next = jest.fn();
    });

    const getResponseData = () => {
        return (res.json as jest.Mock).mock.calls[0]?.[0];
    };

    describe("createQuiz", () => {
        it("should create quiz and return 201", async () => {
            const quiz = { _id: "quiz123", title: "Node.js Basics" };

            req.params = { diplomaId: "diploma123" };
            req.body = { title: "Node.js Basics" };

            (quizService.createQuiz as jest.Mock).mockResolvedValue(quiz);

            await quizController.createQuiz(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(quizService.createQuiz).toHaveBeenCalledWith(
                "diploma123",
                req.body,
            );

            expect(res.status).toHaveBeenCalledWith(201);
            expect(getResponseData().data).toEqual(quiz);
        });

        it("should throw BadRequestError if diplomaId is missing", async () => {
            req.params = {};

            await quizController.createQuiz(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(next).toHaveBeenCalledWith(
                expect.any(BadRequestError),
            );
        });
    });

    describe("updateQuiz", () => {
        it("should update quiz and return 200", async () => {
            const quiz = { _id: "quiz123", title: "Updated Quiz" };

            req.params = { quizId: "quiz123" };
            req.body = { title: "Updated Quiz" };

            (quizService.updateQuiz as jest.Mock).mockResolvedValue(quiz);

            await quizController.updateQuiz(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(quizService.updateQuiz).toHaveBeenCalledWith(
                "quiz123",
                req.body,
            );

            expect(res.status).toHaveBeenCalledWith(200);
            expect(getResponseData().data).toEqual(quiz);
        });

        it("should throw BadRequestError if quizId is missing", async () => {
            req.params = {};

            await quizController.updateQuiz(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(next).toHaveBeenCalledWith(
                expect.any(BadRequestError),
            );
        });
    });

    describe("deleteQuiz", () => {
        it("should delete quiz and return 200", async () => {
            const result = {
                message: "Quiz deleted successfully",
                action: "deleted",
            };

            req.params = { quizId: "quiz123" };

            (quizService.deleteQuiz as jest.Mock).mockResolvedValue(result);

            await quizController.deleteQuiz(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(quizService.deleteQuiz).toHaveBeenCalledWith("quiz123");
            expect(res.status).toHaveBeenCalledWith(200);
            expect(getResponseData().data).toEqual(result);
        });

        it("should throw BadRequestError if quizId is missing", async () => {
            req.params = {};

            await quizController.deleteQuiz(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(next).toHaveBeenCalledWith(
                expect.any(BadRequestError),
            );
        });
    });

    describe("getQuizInstructions", () => {
        it("should return quiz instructions and status 200", async () => {
            const quiz = {
                quizId: "quiz123",
                title: "Node.js Basics",
                durationMinutes: 30,
                instructions: ["Read carefully"],
            };

            req.params = { quizId: "quiz123" };

            (quizService.getQuizInstructions as jest.Mock).mockResolvedValue(quiz);

            await quizController.getQuizInstructions(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(quizService.getQuizInstructions).toHaveBeenCalledWith("quiz123");
            expect(res.status).toHaveBeenCalledWith(200);
            expect(getResponseData().data).toEqual(quiz);
        });

        it("should throw BadRequestError if quizId is missing", async () => {
            req.params = {};

            await quizController.getQuizInstructions(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(next).toHaveBeenCalledWith(
                expect.any(BadRequestError),
            );
        });
    });

    describe("getStudentQuizCatalog", () => {
        it("should return quizzes with pagination metadata", async () => {
            const result = {
                items: [
                    { _id: "quiz1", title: "Node.js Basics" },
                    { _id: "quiz2", title: "TypeScript Basics" },
                ],
                meta: {
                    page: 1,
                    limit: 10,
                    total: 2,
                    totalPages: 1,
                },
            };

            req.params = { diplomaId: "diploma123" };
            req.query = { page: "1", limit: "10" };

            (quizService.getStudentQuizCatalog as jest.Mock).mockResolvedValue(result);

            await quizController.getStudentQuizCatalog(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(quizService.getStudentQuizCatalog).toHaveBeenCalledWith(
                "diploma123",
                req.query,
            );

            expect(res.status).toHaveBeenCalledWith(200);
            expect(getResponseData().data).toEqual(result.items);
            expect(getResponseData().meta).toEqual(result.meta);
        });

        it("should throw BadRequestError if diplomaId is missing", async () => {
            req.params = {};

            await quizController.getStudentQuizCatalog(
                req as Request,
                res as Response,
                next as NextFunction,
            );

            expect(next).toHaveBeenCalledWith(
                expect.any(BadRequestError),
            );
        });
    });
});
