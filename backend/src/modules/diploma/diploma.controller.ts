import type { Request, Response } from "express";
import { diplomaService } from "./diploma.service.js";
import { CreateDiplomaDTO, IdParamDTO } from "./diploma.dto.js";
import { sendSuccess } from "../../common/utils/response-envelope.js";
import { PaginateOptions } from "mongoose";

export class DiplomaController {
    async getAll(req: Request, res: Response): Promise<void> {
        const { page = "1", limit = "10", search } = req.query as unknown as {
            page?: number;
            limit?: number;
            search?: string;
        };

        const filter = search
            ? { title: { $regex: search, $options: "i" } }
            : {};

        const options: PaginateOptions = {
            page: Number(page),
            limit: Number(limit),
            customLabels: {
                totalDocs: "totalDocuments",
                docs: "documents",
            },
            sort: { createdAt: -1 },

        };

        const result = await diplomaService.getAll(filter, options);

        sendSuccess(res, 200, result.documents, {
            page: Number(result.page),
            limit: result.limit,
            total: Number(result.totalDocuments),
            totalPages: result.totalPages,
        });
    }


    async getById(req: Request, res: Response): Promise<void> {
        const { id } = req.params as IdParamDTO;
        const diploma = await diplomaService.getById({ id });
        sendSuccess(res, 200, diploma);
    }

    async create(req: Request, res: Response): Promise<void> {
        const diplomaData = req.body as CreateDiplomaDTO;
        const diploma = await diplomaService.create(diplomaData);
        sendSuccess(res, 201, diploma);
    }

    async update(req: Request, res: Response): Promise<void> {
        const { id } = req.params as IdParamDTO;
        const updateData = req.body as Partial<CreateDiplomaDTO>;
        const diploma = await diplomaService.update({ id }, updateData);
        sendSuccess(res, 200, diploma);
    }

    async delete(req: Request, res: Response): Promise<void> {
        const { id } = req.params as IdParamDTO;
        await diplomaService.delete({ id });
        sendSuccess(res, 200, "Diploma deleted successfully");
    }
}

export const diplomaController = new DiplomaController();