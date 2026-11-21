
import { DiplomaModel } from "./diploma.model.js";
import { PaginateOptions } from "mongoose";
import { CreateDiplomaDTO, IdParamDTO, UpdateDiplomaDTO } from "./diploma.dto.js";
import { AppError } from "../../common/errors/app-error.js";

export class DiplomaService {
    async getAll(filter: Record<string, unknown>, options: PaginateOptions) {
        return DiplomaModel.paginate(
            {
                ...filter,
                isActive: true,
                deletedAt: null,
            },
            options,
        );
    }
    async getById({ id }: IdParamDTO) {
        const diploma = await DiplomaModel.findOne({
            _id: id,
            isActive: true,
            deletedAt: null,
        });
        if (!diploma) {
            throw new AppError("Diploma not found", 404, "DIPLoma_NOT_FOUND");
        }
        return diploma;
    }



    async create(diplomaData: CreateDiplomaDTO) {
        // check if a diploma with the same title already exists
        const existingDiploma = await DiplomaModel.findOne({
            title: diplomaData.title,
            deletedAt: null,
        });
        if (existingDiploma) {
            throw new AppError("Diploma with this title already exists", 400, "DUPLICATE_DIPLOMA_TITLE");
        }
        return DiplomaModel.create(diplomaData);
    }

    async update({ id }: IdParamDTO, updateData: UpdateDiplomaDTO) {
        return DiplomaModel.findByIdAndUpdate(id, updateData, { new: true });
    }

    async delete({ id }: IdParamDTO) {
        // check if the diploma exists and is not already deleted
        const diploma = await DiplomaModel.findOne({
            _id: id,
            deletedAt: null,
        });
        if (!diploma) {
            throw new AppError("Diploma not found or already deleted", 404, "DIPLOMA_NOT_FOUND");
        }

        return DiplomaModel.findByIdAndUpdate(id, { deletedAt: new Date() }, { new: true });
    }
}

export const diplomaService = new DiplomaService();