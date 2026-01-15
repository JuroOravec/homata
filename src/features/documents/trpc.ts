import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import {
  listDocumentsOp,
  createDocumentOp,
  getDocumentOp,
  updateDocumentOp,
  deleteDocumentOp,
  downloadDocumentOp,
} from "./operations";
import { operationResultToError } from "@/temporal/utils";
import { DocumentZod } from "./validators";

export const documentsRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z.object({
        homeId: DocumentZod.homeId,
        category: DocumentZod.category.optional(),
        searchQuery: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await listDocumentsOp({
        userId: ctx.session.user.id,
        homeId: input.homeId,
        searchQuery: input.searchQuery,
        category: input.category,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  create: protectedProcedure
    .input(
      z.object({
        homeId: DocumentZod.homeId,
        category: DocumentZod.category,
        title: DocumentZod.title,
        description: DocumentZod.description,
        fileName: DocumentZod.fileName,
        mimeType: DocumentZod.mimeType,
        tags: DocumentZod.tags.default([]),
        fileData: z.string(), // Base64 encoded file
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }

      // Convert base64 to File-like object for operations
      const buffer = Buffer.from(input.fileData, "base64");

      // Validate file size (10MB max)
      if (buffer.length > 10 * 1024 * 1024) {
        throw new Error("File too large. Maximum size is 10MB");
      }

      // Create a File-like object from the buffer
      const file = new File([buffer], input.fileName, {
        type: input.mimeType,
      });

      const response = await createDocumentOp({
        userId: ctx.session.user.id,
        homeId: input.homeId,
        file,
        title: input.title,
        description: input.description ?? null,
        category: input.category,
        tags: input.tags,
      });

      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  get: protectedProcedure
    .input(
      z.object({
        documentId: DocumentZod.id,
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await getDocumentOp({
        userId: ctx.session.user.id,
        documentId: input.documentId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  update: protectedProcedure
    .input(
      z.object({
        documentId: DocumentZod.id,
        title: DocumentZod.title.optional(),
        description: DocumentZod.description.optional(),
        category: DocumentZod.category.optional(),
        tags: DocumentZod.tags.optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await updateDocumentOp({
        userId: ctx.session.user.id,
        documentId: input.documentId,
        title: input.title,
        description: input.description,
        category: input.category,
        tags: input.tags,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  delete: protectedProcedure
    .input(
      z.object({
        documentId: DocumentZod.id,
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await deleteDocumentOp({
        userId: ctx.session.user.id,
        documentId: input.documentId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  download: protectedProcedure
    .input(
      z.object({
        documentId: DocumentZod.id,
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await downloadDocumentOp({
        userId: ctx.session.user.id,
        documentId: input.documentId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),
});
