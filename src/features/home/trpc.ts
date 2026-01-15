import { z } from "zod";

import { ZOD } from "@/app/constants";
import { createTRPCRouter, protectedProcedure } from "@/lib/trpc/server";
import { operationResultToError } from "@/temporal/utils";
import {
  listHomesOp,
  getHomeOp,
  getHomeBySlugOp,
  createHomeOp,
  updateHomeOp,
  deleteHomeOp,
} from "./operations";

export const homeRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z.object({
        workspaceId: ZOD.WORKSPACE_ID,
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await listHomesOp({
        userId: ctx.session.user.id,
        workspaceId: input.workspaceId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  get: protectedProcedure
    .input(
      z.object({
        homeId: ZOD.HOME_ID,
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await getHomeOp({
        userId: ctx.session.user.id,
        homeId: input.homeId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  getBySlug: protectedProcedure
    .input(
      z.object({
        homeSlug: z.string().min(1, "Home slug cannot be empty"),
      })
    )
    .query(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await getHomeBySlugOp({
        userId: ctx.session.user.id,
        homeSlug: input.homeSlug,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  create: protectedProcedure
    .input(
      z.object({
        workspaceId: ZOD.WORKSPACE_ID,
        name: z.string().min(1, "Name cannot be empty"),
        address: z.string().nullable().optional(),
        type: ZOD.HOME_TYPE,
        role: ZOD.HOME_ROLE.optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await createHomeOp({
        userId: ctx.session.user.id,
        workspaceId: input.workspaceId,
        name: input.name,
        address: input.address ?? null,
        type: input.type,
        role: input.role,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  update: protectedProcedure
    .input(
      z.object({
        homeId: ZOD.HOME_ID,
        name: z.string().min(1, "Name cannot be empty").optional(),
        address: z.string().nullable().optional(),
        type: ZOD.HOME_TYPE.optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await updateHomeOp({
        userId: ctx.session.user.id,
        homeId: input.homeId,
        name: input.name,
        address: input.address,
        type: input.type,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),

  delete: protectedProcedure
    .input(
      z.object({
        homeId: ZOD.HOME_ID,
      })
    )
    .mutation(async ({ input, ctx }) => {
      if (!ctx.session.user.id) {
        throw new Error("Unauthorized");
      }
      const response = await deleteHomeOp({
        userId: ctx.session.user.id,
        homeId: input.homeId,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),
});
