import type { Document, DocCategory, HomeUser, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import type { OperationResponse } from "@/temporal/types";
import { validateModelFields } from "@/lib/validators";
import { DocumentZod } from "./validators";

/**
 * Lists documents for a given home that the user has access to.
 */
export async function listDocuments(input: {
  userId: string;
  homeId: string;
  searchQuery?: string;
  category?: DocCategory;
}): Promise<OperationResponse<Document[]>> {
  const { userId, homeId, searchQuery, category } = input;

  // Verify user has access to this home
  const homeUserResult = await _verifyHomeUserAccess({
    homeId,
    userId,
    needsMutate: false,
  });
  if (homeUserResult.error) return homeUserResult;

  const documents = await prisma.document.findMany({
    where: {
      homeId,
      ...(searchQuery
        ? {
            OR: [
              {
                title: {
                  contains: searchQuery,
                  mode: "insensitive",
                },
              },
              {
                description: {
                  contains: searchQuery,
                  mode: "insensitive",
                },
              },
              { tags: { hasSome: [searchQuery] } },
            ],
          }
        : {}),
      ...(category ? { category: category } : {}),
    },
    orderBy: { uploadedAt: "desc" },
  });

  return {
    data: documents,
    status: 200,
    error: null,
  };
}

export async function getDocument(input: {
  userId: string;
  documentId: string;
}): Promise<OperationResponse<Document>> {
  const { userId, documentId } = input;

  const documentResult = await _verifyDocumentAccess({
    documentId,
    userId,
    needsMutate: false,
  });
  if (documentResult.error) return documentResult;

  return {
    data: documentResult.data!,
    status: 200,
    error: null,
  };
}

export async function createDocument(input: {
  userId: string;
  homeId: string;
  title: string;
  description: string | null;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  category: string;
  tags: string[];
}): Promise<OperationResponse<Document>> {
  // prettier-ignore
  const { userId, homeId, title, description, fileName, filePath, fileSize, mimeType, category, tags } = input;

  // Verify user has access to this home and can mutate (not GUEST)
  const homeUserResult = await _verifyHomeUserAccess({
    homeId,
    userId,
    needsMutate: true,
  });
  if (homeUserResult.error) return homeUserResult;

  const createData: Prisma.DocumentCreateInput = {
    title,
    description,
    fileName,
    filePath,
    fileSize,
    mimeType,
    category: category as DocCategory,
    tags,
    home: {
      connect: {
        id: homeId,
      },
    },
  };

  // Validate the data
  // Skip fields that are set automatically by Prisma (uploadedAt, updatedAt) or optional fields (expiresAt)
  const validationResult = validateModelFields(createData, DocumentZod, {
    allowPartial: false,
    allowExtra: false,
    skipFields: ["id", "homeId", "uploadedAt", "expiresAt", "updatedAt"],
  });
  if (validationResult.error) {
    return validationResult;
  }

  const document = await prisma.document.create({
    data: createData,
  });

  return {
    data: document,
    status: 200,
    error: null,
  };
}

export async function updateDocument(input: {
  userId: string;
  documentId: string;
  title?: string;
  description?: string | null;
  category?: DocCategory;
  tags?: string[];
}): Promise<OperationResponse<Document>> {
  const { userId, documentId, title, description, category, tags } = input;

  const documentResult = await _verifyDocumentAccess({
    documentId,
    userId,
    needsMutate: true,
  });
  if (documentResult.error) return documentResult;

  const updateData: Prisma.DocumentUpdateInput = {
    ...(title !== undefined ? { title } : null),
    ...(description !== undefined ? { description } : null),
    ...(category !== undefined ? { category } : null),
    ...(tags !== undefined ? { tags } : null),
  };

  // Validate the data
  const validationResult = validateModelFields(updateData, DocumentZod, {
    allowPartial: true,
    allowExtra: false,
    skipFields: ["id", "homeId", "uploadedAt", "expiresAt", "updatedAt"],
  });
  if (validationResult.error) {
    return validationResult;
  }

  const updatedDocument = await prisma.document.update({
    where: { id: documentId },
    data: updateData,
  });

  return {
    data: updatedDocument,
    status: 200,
    error: null,
  };
}

export async function deleteDocument(input: {
  userId: string;
  documentId: string;
}): Promise<OperationResponse<{ success: boolean }>> {
  const { userId, documentId } = input;

  const documentResult = await _verifyDocumentAccess({
    documentId,
    userId,
    needsMutate: true,
  });
  if (documentResult.error) return documentResult;

  await prisma.document.delete({
    where: { id: documentId },
  });

  return {
    data: { success: true },
    status: 200,
    error: null,
  };
}

async function _verifyDocumentAccess(input: {
  documentId: string;
  userId: string;
  needsMutate: boolean;
}): Promise<OperationResponse<Document>> {
  // Get document and verify user has access to the home
  const document = await prisma.document.findUnique({
    where: { id: input.documentId },
    include: {
      home: {
        include: {
          users: {
            where: {
              workspaceUser: { userId: input.userId },
            },
          },
        },
      },
    },
  });

  if (!document || document.home.users.length === 0) {
    return {
      data: null,
      status: 404,
      error: "Document not found or access denied",
    };
  }

  const homeUser = document.home.users[0];
  if (input.needsMutate && homeUser.role === "GUEST") {
    return {
      data: null,
      status: 403,
      error: "GUEST role cannot perform mutations",
    };
  }

  return {
    data: document,
    status: 200,
    error: null,
  };
}

async function _verifyHomeUserAccess(input: {
  homeId: string;
  userId: string;
  needsMutate: boolean;
}): Promise<OperationResponse<HomeUser>> {
  // Verify user has access to this home
  const homeUser = await prisma.homeUser.findFirst({
    where: {
      homeId: input.homeId,
      workspaceUser: { userId: input.userId },
    },
  });

  if (!homeUser) {
    return {
      data: null,
      status: 404,
      error: "Home not found or access denied",
    };
  }

  if (input.needsMutate && homeUser.role === "GUEST") {
    return {
      data: null,
      status: 403,
      error: "GUEST role cannot perform mutations",
    };
  }

  return {
    data: homeUser,
    status: 200,
    error: null,
  };
}

export async function uploadFile(input: {
  fileBuffer: Buffer;
  filePath: string;
  mimeType: string;
}): Promise<string> {
  await storage.upload(input.fileBuffer, input.filePath, input.mimeType);
  return input.filePath;
}

export async function downloadFile({
  filePath,
}: {
  filePath: string;
}): Promise<Buffer> {
  return storage.download(filePath);
}

export async function deleteFile({
  filePath,
}: {
  filePath: string;
}): Promise<void> {
  await storage.delete(filePath);
}
