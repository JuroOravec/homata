import { proxyActivities } from "@temporalio/workflow";
import type { DocCategory, Document } from "@prisma/client";

import type { OperationResponse } from "@/temporal/types";
import type * as activities from "./activities";

const {
  listDocuments,
  getDocument,
  createDocument,
  updateDocument,
  uploadFile,
  downloadFile,
  deleteDocument,
  deleteFile,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: "60 seconds", // Longer timeout for file operations
  retry: {
    maximumAttempts: 3,
  },
});

export interface ListDocumentsInput {
  userId: string;
  homeId: string;
  searchQuery?: string;
  category?: DocCategory;
}

export interface GetDocumentInput {
  userId: string;
  documentId: string;
}

export interface CreateDocumentInput {
  userId: string;
  homeId: string;
  title: string;
  description: string | null;
  fileName: string;
  fileBuffer: number[]; // Serialized as array for workflow
  mimeType: string;
  category: string;
  tags: string[];
}

export interface UpdateDocumentInput {
  userId: string;
  documentId: string;
  title?: string;
  description?: string | null;
  category?: DocCategory;
  tags?: string[];
}

export interface DownloadDocumentInput {
  userId: string;
  documentId: string;
}

export interface DeleteDocumentInput {
  userId: string;
  documentId: string;
}

export async function listDocumentsWorkflow(
  input: ListDocumentsInput
): Promise<OperationResponse<Document[]>> {
  return listDocuments(input);
}

export async function getDocumentWorkflow(
  input: GetDocumentInput
): Promise<OperationResponse<Document>> {
  return getDocument(input);
}

export async function createDocumentWorkflow(
  input: CreateDocumentInput
): Promise<OperationResponse<Document>> {
  // Convert array back to Buffer
  const buffer = Buffer.from(input.fileBuffer);

  // Validate file size (10MB max)
  if (buffer.length > 10 * 1024 * 1024) {
    return {
      data: null,
      status: 400,
      error: "File too large. Maximum size is 10MB",
    };
  }

  // Generate unique file path
  const ext = input.fileName.split(".").pop() || "";
  const fileId = crypto.randomUUID();
  const filePath = `${input.homeId}/${fileId}.${ext}`;

  // Step 1: Upload file to storage
  await uploadFile({
    fileBuffer: buffer,
    filePath,
    mimeType: input.mimeType,
  });

  // Step 2: Create document record (activity handles access control)
  const result = await createDocument({
    userId: input.userId,
    homeId: input.homeId,
    title: input.title,
    description: input.description,
    fileName: input.fileName,
    filePath,
    fileSize: buffer.length,
    mimeType: input.mimeType,
    category: input.category,
    tags: input.tags,
  });

  return result;
}

export async function updateDocumentWorkflow(
  input: UpdateDocumentInput
): Promise<OperationResponse<Document>> {
  return updateDocument(input);
}

export async function downloadDocumentWorkflow(
  input: DownloadDocumentInput
): Promise<
  OperationResponse<{
    document: Document;
    fileBuffer: number[];
  }>
> {
  // Get document (activity handles access control)
  const documentResult = await getDocument(input);
  if (documentResult.error) return documentResult;

  const document = documentResult.data!;
  const fileBuffer = await downloadFile({ filePath: document.filePath });

  return {
    data: {
      document,
      fileBuffer: Array.from(fileBuffer), // Serialize for workflow
    },
    status: 200,
    error: null,
  };
}

export async function deleteDocumentWorkflow(
  input: DeleteDocumentInput
): Promise<OperationResponse<{ success: boolean }>> {
  // Get document to get file path (activity handles access control)
  const documentResult = await getDocument(input);
  if (documentResult.error) return documentResult;

  const document = documentResult.data!;

  // Step 1: Delete file from storage
  await deleteFile({ filePath: document.filePath });

  // Step 2: Delete document record (activity handles access control)
  return deleteDocument(input);
}
