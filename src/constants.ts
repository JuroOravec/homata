import { z } from "zod";

import { DocCategory, HomeRole, HomeType } from "@prisma/client";

export const DOCUMENT_CATEGORIES: DocCategory[] = Object.values(DocCategory);

//////////////////////////////////////////
// ZOD FIELDS
// Definitions for common fields
//////////////////////////////////////////

// TODO - MOVE THESE TO `validator.ts` of each feature
// TODO - MOVE THESE TO `validator.ts` of each feature
// TODO - MOVE THESE TO `validator.ts` of each feature
export const ZOD = {
  HOME_ID: z.string().min(1, "Home ID cannot be empty"),
  HOME_TYPE: z.enum(Object.values(HomeType)),
  HOME_ROLE: z.enum(Object.values(HomeRole)),
  WORKSPACE_ID: z.string().min(1, "Workspace ID cannot be empty"),
  // TODO - FINISH THIS
  __TODO_ID: z.string().min(1, "Home ID cannot be empty"),
} as const
