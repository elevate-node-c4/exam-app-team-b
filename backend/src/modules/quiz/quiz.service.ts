import quizRepository from "./quiz.repository";
import type { CreateQuizDto, ListQuizzesDto, UpdateQuizDto } from "./quiz.dto";
import type { QuizDocument } from "./quiz.model";

import {
    NotFoundError,
    ConflictError,
    BadRequestError,
} from "../../common/errors/app-error";

class QuizService {

    // Create Quiz
    createQuiz = async (diplomaId: string, data: CreateQuizDto) => {
        const diploma = await quizRepository.findActiveDiploma(diplomaId);

        if (!diploma) {
            throw new NotFoundError(
                "Active diploma not found",
                "DIPLOMA_NOT_FOUND",
            );
        }
        const existingQuiz = await quizRepository.findOne({
            diplomaId: diploma._id,
            title: data.title,
            isArchived: false,
        });
        if (existingQuiz) {
            throw new ConflictError(
                "A quiz with this title already exists in this diploma",
                "QUIZ_TITLE_TAKEN",
            );
        }
        const quiz = await quizRepository.create({
            ...data,
            diplomaId: diploma._id,
        });
        await quizRepository.incrementDiplomaQuizzesCount(
            diploma._id,
            1,
        );
        return quiz;
    };

    // Update Quiz
    updateQuiz = async (quizId: string, data: UpdateQuizDto) => {

        const quiz = await quizRepository.findActiveById(quizId);

        if (!quiz) {
            throw new NotFoundError("Quiz not found", "QUIZ_NOT_FOUND");
        }
        
        if (data.title && data.title !== quiz.title) {
            const existingQuiz = await quizRepository.findOne({
                diplomaId: quiz.diplomaId,
                title: data.title,
                isArchived: false,
                _id: { $ne: quiz._id },
            });
            if (existingQuiz) {
                throw new ConflictError("A quiz with this title already exists in this diploma");
            }
        }
        
        if (data.isPublished === true && !quiz.isPublished) {

            const questionsCount = await quizRepository.countQuestions(
                quiz._id,
            );
            if (questionsCount < 1) {
                throw new BadRequestError("Cannot publish a quiz without at least one question");
            }
            const duration = data.durationMinutes ?? quiz.durationMinutes;
            if (duration < 1) {
                throw new BadRequestError("Quiz duration must be at least one minute");
            }
        }

        //  Remove undefined properties
        const updateData = Object.fromEntries(
            Object.entries(data).filter(
                ([, value]) => value !== undefined,
            ),
        ) as Partial<QuizDocument>;
        
        const updatedQuiz = await quizRepository.updateById(
            quiz._id,
            updateData,
        );
        if (!updatedQuiz) {
            throw new NotFoundError(
                "Quiz not found",
                "QUIZ_NOT_FOUND",
            );
        }

        return updatedQuiz;
    };

    
    deleteQuiz = async (quizId: string) => {
        
        const quiz = await quizRepository.findActiveById(quizId);

        if (!quiz) {
            throw new NotFoundError(
                "Quiz not found",
                "QUIZ_NOT_FOUND",
            );
        }

        const hasAttempts = await quizRepository.hasAttempts(quiz._id);

        if (hasAttempts) {
            const archivedQuiz = await quizRepository.archiveById(quiz._id);
            if (!archivedQuiz) {
                throw new NotFoundError(
                    "Quiz not found",
                    "QUIZ_NOT_FOUND",
                );
            }
            await quizRepository.incrementDiplomaQuizzesCount(
                quiz.diplomaId,
                -1,
            );
            return {
                message: "Quiz archived successfully",
                action: "archived",
                quiz: archivedQuiz,
            };
        }

        const result = await quizRepository.deleteById(quiz._id);

        if (result.deletedCount === 0) {
            throw new NotFoundError(
                "Quiz not found",
                "QUIZ_NOT_FOUND",
            );
        }
        await quizRepository.incrementDiplomaQuizzesCount(
            quiz.diplomaId,
            -1,
        );
        return {
            message: "Quiz deleted successfully",
            action: "deleted",
        };
    };

    // Get Quiz Instructions - Pre-exam
    getQuizInstructions = async (quizId: string) => {
        const quiz = await quizRepository.findOne({
            _id: quizId,
            isArchived: false,
            isPublished: true,
        });

        if (!quiz) {
            throw new NotFoundError(
                "Published quiz not found",
                "QUIZ_NOT_FOUND",
            );
        }

        return {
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
        };
    };


    // Get Student Quiz Catalog
    getStudentQuizCatalog = async (
        diplomaId: string,
        filters: ListQuizzesDto,
    ) => {
        const diploma = await quizRepository.findActiveDiploma(diplomaId);

        if (!diploma) {
            throw new NotFoundError(
                "Active diploma not found",
                "DIPLOMA_NOT_FOUND",
            );
        }

        const page = filters.page ?? 1;
        const limit = filters.limit ?? 10;
        const skip = (page - 1) * limit;

        const { items, total } = await quizRepository.list(
            {
                diplomaId: diploma._id,
                category: filters.category,
                search: filters.search,
                publishedOnly: true,
            },
            skip,
            limit,
        );

        return {
            items,
            meta: {page,limit,total,totalPages: Math.ceil(total / limit)},
        };
    };
}

export default new QuizService();