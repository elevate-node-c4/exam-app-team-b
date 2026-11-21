import { Router } from "express";

import { createDiplomaSchema, getAllDiplomasSchema, idParamSchema, updateDiplomaSchema } from "./diploma.dto.js";
import { diplomaController } from "./diploma.controller.js";
import { asyncHandler } from "../../common/middlewares/async-handler.js";
import { validateRequest } from "../../common/middlewares/validate-request.js";
import { authJwt } from "../../common/middlewares/auth-jwt.js";
import { requireRole } from "../../common/middlewares/require-role.js";

const router = Router();

// Get all diplomas route
router.get(
    "/",
    authJwt,
    validateRequest({
        query: getAllDiplomasSchema,
    }),
    asyncHandler(diplomaController.getAll),
);

// Get diploma by ID route
router.get(
    "/:id",
    authJwt,
    validateRequest({
        params: idParamSchema
    }),
    asyncHandler(diplomaController.getById),
);
// Create diploma route
router.post(
    "/",
    authJwt,
    requireRole('admin'),
    validateRequest({ body: createDiplomaSchema }),
    asyncHandler(diplomaController.create),
);
// Update diploma route
router.patch(
    "/:id",
    authJwt,
    requireRole('admin'),
    validateRequest({
        params: idParamSchema,
        body: updateDiplomaSchema
    }),
    asyncHandler(diplomaController.update),
);
// Delete diploma route
router.delete(
    "/:id",
    authJwt,
    requireRole('admin'),
    validateRequest({
        params: idParamSchema,
    }),
    asyncHandler(diplomaController.delete),
);

export default router;