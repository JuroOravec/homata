import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "@/lib/trpc/server";
import { operationResultToError } from "@/temporal/utils";
import { registerUserOp } from "./operations";
import { RegisterUserZod } from "./validators";

export const authRouter = createTRPCRouter({
  register: publicProcedure
    .input(
      z.object({
        name: RegisterUserZod.name,
        email: RegisterUserZod.email,
        password: RegisterUserZod.password,
      })
    )
    .mutation(async ({ input }) => {
      const response = await registerUserOp({
        name: input.name ?? null,
        email: input.email,
        password: input.password,
      });
      if (response.error) {
        throw operationResultToError(response);
      }
      return response.data;
    }),
});
