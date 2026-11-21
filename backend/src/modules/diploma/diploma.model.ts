import { Schema, model } from "mongoose";
import mongoosePaginate from "mongoose-paginate-v2";

export interface DiplomaDocument {
  title: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  quizzesCount: number;
  deletedAt?: Date;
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
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  },
);
diplomaSchema.plugin(mongoosePaginate);

diplomaSchema.index({ title: 1 }, { unique: true });
diplomaSchema.index({ isActive: 1, title: 1 });

import { PaginateModel } from "mongoose";

export const DiplomaModel = model(
  "Diploma",
  diplomaSchema
) as PaginateModel<DiplomaDocument>;
