import { Schema, Types, model } from "mongoose";

export const QUESTION_TYPES = ["single", "multi"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export interface QuestionOptionSubdocument {
  optionId: string;
  text: string;
}

export interface QuestionDocument {
  quizId: Types.ObjectId;
  type: QuestionType;
  text: string;
  options: QuestionOptionSubdocument[];
  correctOptionIds: string[];
  points: number;
  createdAt: Date;
  updatedAt: Date;
}

const questionOptionSchema = new Schema<QuestionOptionSubdocument>(
  {
    optionId: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const questionSchema = new Schema<QuestionDocument>(
  {
    quizId: {
      type: Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
    },
    type: { type: String, enum: QUESTION_TYPES, required: true },
    text: { type: String, required: true, trim: true },
    options: { type: [questionOptionSchema], required: true },
    correctOptionIds: { type: [String], required: true },
    points: { type: Number, default: 1, min: 1, required: true },
  },
  {
    timestamps: true,
  },
);

questionSchema.index({ quizId: 1 });

export const QuestionModel = model<QuestionDocument>("Question", questionSchema);
