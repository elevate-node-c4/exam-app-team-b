import { Schema, Types, model } from "mongoose";

export interface QuizDocument {
  diplomaId: Types.ObjectId;
  title: string;
  description: string;
  category?: string | undefined;
  imageUrl: string;
  durationMinutes: number;
  passingScorePercentage: number;
  instructions: string[];
  isPublished: boolean;
  questionsCount: number;
  totalPoints: number;
  createdAt: Date;
  updatedAt: Date;
  isArchived: boolean;
}

const quizSchema = new Schema<QuizDocument>(
  {
    diplomaId: {
      type: Schema.Types.ObjectId,
      ref: "Diploma",
      required: true,
    },
    title: { 
      type: String,
      required: true, 
      trim: true 
    },
    description: { 
      type: String, 
      required: true, 
      trim: true 
    },
    category: { 
      type: String, 
      trim: true 
    },
    imageUrl: { 
      type: String, 
      required: true, 
      trim: true 
    },
    durationMinutes: { 
      type: Number, 
      required: true, 
      min: 1 
    },
    passingScorePercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 50,
      required: true,
    },
    instructions: { 
      type: [String], 
      default: [], 
      required: true 
    },
    isPublished: { 
      type: Boolean, 
      default: false, 
      required: true 
    },
    questionsCount: { 
      type: Number, 
      default: 0, 
      min: 0, 
      required: true 
    },
    totalPoints: 
    { type: Number, 
      default: 0, 
      min: 0, 
      required: true 
    },
    isArchived: {
      type: Boolean,
      default: false,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

quizSchema.index({ diplomaId: 1, isArchived: 1, isPublished: 1, category: 1, title: 1 });

quizSchema.index({ diplomaId: 1, title: 1 },{
    unique: true,
    partialFilterExpression: { isArchived: false },
});

export const QuizModel = model<QuizDocument>("Quiz", quizSchema);
