
import { Router } from "express";
import quizController from "./quiz.controller";
import {
    createQuizSchema,
    deleteQuizSchema,
    getQuizSchema,
    listQuizzesSchema,
    updateQuizSchema,
} from "./quiz.validation";
import { validateRequest } from "../../common/middlewares/validate-request";
import { requireRole } from "../../common/middlewares/require-role";
import { authJwt } from "../../common/middlewares/auth-jwt";

const router = Router();

// Admin: Create Quiz
router.post(
    "/admin/diplomas/:diplomaId/quizzes",
    authJwt,
    requireRole("admin"),
    validateRequest({
        body: createQuizSchema.body,
        params: createQuizSchema.params,
    }),
    quizController.createQuiz,
);

// Admin: Update Quiz
router.patch(
    "/admin/quizzes/:quizId",
    authJwt,
    requireRole("admin"),
    validateRequest({
        body: updateQuizSchema.body,
        params: updateQuizSchema.params,
    }),
    quizController.updateQuiz,
);

// Admin: Delete or Archive Quiz
router.delete(
    "/admin/quizzes/:quizId",
    authJwt,
    requireRole("admin"),
    validateRequest({
        params: deleteQuizSchema.params,
    }),
    quizController.deleteQuiz,
);

// Student: Get Quiz Instructions
router.get(
    "/quizzes/:quizId",
    authJwt,
    validateRequest({
        params: getQuizSchema.params,
    }),
    quizController.getQuizInstructions,
);

// Student: Get Quiz Catalog
router.get(
    "/diplomas/:diplomaId/quizzes",
    authJwt,
    validateRequest({
        params: listQuizzesSchema.params,
        query: listQuizzesSchema.query,
    }),
    quizController.getStudentQuizCatalog,
);

export default router;
