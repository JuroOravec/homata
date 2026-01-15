import z from "zod";

import { type Document, DocCategory } from "@prisma/client";
import { ZOD } from "@/constants";

// MIME type validation - basic pattern for common MIME types
// Matches patterns like: text/plain, image/jpeg, application/pdf, etc.
export const MIME_TYPE_REGEX = /^[a-z]+\/[a-z0-9][a-z0-9!#$&\-\^_.]*$/i;

export const DocumentZod = {
  id: z.string().nonempty("Document ID cannot be empty"),
  title: z.string().nonempty("Document title cannot be empty"),
  description: z.string().nullable().optional(),
  fileName: z.string().nonempty("File name cannot be empty"),
  filePath: z.string().nonempty("File path cannot be empty"),
  // NOTE: File size stored as integer (bytes)
  fileSize: z.int("File size must be a valid integer"),
  mimeType: z.string().regex(MIME_TYPE_REGEX, "MIME type must be a valid MIME type"),
  category: z.enum(DocCategory, "Document category must be one of pre-defined values"),
  tags: z.array(z.string(), "Tags must be an array of strings"),
  extractedText: z.string().nullable().optional(),
  uploadedAt: z.date(),
  expiresAt: z.date().nullable().optional(),
  updatedAt: z.date(),
  homeId: ZOD.HOME_ID,
  personId: ZOD.__TODO_ID.optional(),
  propertyId: ZOD.__TODO_ID.optional(),
  taxDeclarationId: ZOD.__TODO_ID.optional(),
  inventoryItemId: ZOD.__TODO_ID.optional(),
} satisfies Record<keyof Document, z.ZodSchema>;
