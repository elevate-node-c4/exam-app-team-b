import { Schema, model } from "mongoose";

export interface DiplomaDocument {
  title: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  quizzesCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const diplomaSchema = new Schema<DiplomaDocument>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    imageUrl: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true, required: true },
    quizzesCount: { type: Number, default: 0, min: 0, required: true },
  },
  {
    timestamps: true,
  },
);

diplomaSchema.index({ title: 1 }, { unique: true });
diplomaSchema.index({ isActive: 1, title: 1 });

export const DiplomaModel = model<DiplomaDocument>("Diploma", diplomaSchema);
