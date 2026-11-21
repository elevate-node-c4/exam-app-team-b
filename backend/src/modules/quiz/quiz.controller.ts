import type { RequestHandler } from "express";
import quizService from "./quiz.service";
import { BadRequestError } from "../../common/errors/app-error";
import { asyncHandler } from "../../common/middlewares/async-handler";
import { sendSuccess } from "../../common/utils/response-envelope";
import type { ListQuizzesDto } from "./quiz.dto";

class QuizController {

    // Create Quiz
    createQuiz: RequestHandler = asyncHandler(async (req, res) => {
        const { diplomaId } = req.params;

        if (!diplomaId) {
            throw new BadRequestError("Diploma ID is required");
        }

        const quiz = await quizService.createQuiz(
            diplomaId,
            req.body,
        );

        sendSuccess(res, 201, quiz);
    });

    // Update Quiz
    updateQuiz: RequestHandler = asyncHandler(async (req, res) => {
        const { quizId } = req.params;

        if (!quizId) {
            throw new BadRequestError("Quiz ID is required");
        }

        const quiz = await quizService.updateQuiz(
            quizId,
            req.body,
        );

        sendSuccess(res, 200, quiz);
    });

    // Delete Quiz
    deleteQuiz: RequestHandler = asyncHandler(async (req, res) => {
        const { quizId } = req.params;

        if (!quizId) {
            throw new BadRequestError("Quiz ID is required");
        }

        const result = await quizService.deleteQuiz(quizId);

        sendSuccess(res, 200, result);
    });

    // Get Quiz Instructions - Pre-exam
    getQuizInstructions: RequestHandler = asyncHandler(async (req, res) => {
        const { quizId } = req.params;

        if (!quizId) {
            throw new BadRequestError("Quiz ID is required");
        }

        const quiz = await quizService.getQuizInstructions(quizId);

        return sendSuccess(res, 200, quiz);
    });


    // Get Student Quiz Catalog
    getStudentQuizCatalog: RequestHandler = asyncHandler(async (req, res) => {
        const { diplomaId } = req.params;

        if (!diplomaId) {
            throw new BadRequestError("Diploma ID is required");
        }

        const result = await quizService.getStudentQuizCatalog(
            diplomaId,
            req.query as unknown as ListQuizzesDto,
        );

        return sendSuccess(res, 200, result.items, result.meta);
    });

}

export default new QuizController();