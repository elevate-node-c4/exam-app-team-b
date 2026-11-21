import { Types } from "mongoose";
import { QuizModel, type QuizDocument } from "./quiz.model";
import { DiplomaModel } from "../diploma/diploma.model";
import { QuizAttemptModel } from "../attempt/attempt.model";
import { QuestionModel } from "../question/question.model";

interface ListFilter {
    diplomaId: Types.ObjectId;
    category?: string | undefined;
    search?: string | undefined;
    publishedOnly: boolean;
}

class QuizRepository {

    async findActiveDiploma(diplomaId: string) {
        return DiplomaModel.findOne({ _id: diplomaId, isActive: true });
    }
    async incrementDiplomaQuizzesCount(diplomaId: Types.ObjectId, value: number) {
        return DiplomaModel.updateOne(
            { _id: diplomaId },
            { $inc: { quizzesCount: value } },
        );
    }


    async create(data: Partial<QuizDocument>) {
        return QuizModel.create(data);
    }

    async findOne(filter: Record<string, unknown>) {
        return QuizModel.findOne(filter);
    }


    async findActiveById(id: string) {
        return QuizModel.findOne({ _id: id, isArchived: false });
    }

    async list(filter: ListFilter, skip: number, limit: number) {
        const query: Record<string, unknown> = {
            diplomaId: filter.diplomaId,
            isArchived: false,
        };
        if (filter.publishedOnly) {
            query.isPublished = true;
        }
        if (filter.category) {
            query.category = filter.category;
        }
        if (filter.search) {
            query.title = {
                $regex: filter.search,
                $options: "i",
            };
        }
        const [items, total] = await Promise.all([
            QuizModel.find(query)
                .select(
                    "title description imageUrl category durationMinutes passingScorePercentage questionsCount totalPoints",
                )
                .sort({ category: 1, title: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            QuizModel.countDocuments(query),
        ]);
        return { items, total };
    }


    async updateById(id: Types.ObjectId, update: Partial<QuizDocument>) {
        return QuizModel.findByIdAndUpdate(id, update, {
            new: true,
            runValidators: true,
        });
    }

   async deleteById(id: Types.ObjectId) {
        return QuizModel.deleteOne({
            _id: id,
            isArchived: false,
        });
    }

    async archiveById(id: Types.ObjectId) {
        return QuizModel.findOneAndUpdate(
            {
                _id: id,
                isArchived: false,
            },
            {
                isArchived: true,
                isPublished: false,
            },
            {
                new: true,
                runValidators: true,
            },
        );
    }

    async hasAttempts(quizId: Types.ObjectId): Promise<boolean> {
        const found = await QuizAttemptModel.exists({ quizId });
        return found !== null;
    }

    async countQuestions(quizId: Types.ObjectId): Promise<number> {
        return QuestionModel.countDocuments({ quizId });
    }
}

export default new QuizRepository();