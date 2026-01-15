import { z } from "zod";

import { ZOD } from "@/app/constants";
import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import { operationResultToError } from "@/temporal/utils";
import {
  listWorkspacesOp,
  getWorkspaceOp,
  createWorkspaceOp,
  updateWorkspaceOp,
  deleteWorkspaceOp,
} from "./operations";

export const workspaceRouter = createTRPCRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.session.user.id) {
      throw new Error("Unauthorized");
    }
    const response = await listWorkspacesOp(ctx.session.user.id);
    if (response.error) {
      throw operationResultToError(response);
    }
    return response.data;
  }),

  get: protectedProcedure
    .input(
      z.object({
        workspaceId: ZOD.WORKSPACE_ID,
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await getWorkspaceOp({
        userId: ctx.session.user.id,
        workspaceId: input.workspaceId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1, "Name cannot be empty"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await createWorkspaceOp({
        userId: ctx.session.user.id,
        name: input.name,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  update: protectedProcedure
    .input(
      z.object({
        workspaceId: ZOD.WORKSPACE_ID,
        name: z.string().min(1, "Name cannot be empty").optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await updateWorkspaceOp({
        userId: ctx.session.user.id,
        workspaceId: input.workspaceId,
        name: input.name,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  delete: protectedProcedure
    .input(
      z.object({
        workspaceId: ZOD.WORKSPACE_ID,
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await deleteWorkspaceOp({
        userId: ctx.session.user.id,
        workspaceId: input.workspaceId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),
});
