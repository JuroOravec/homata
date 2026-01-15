import { getTemporalClient, TASK_QUEUE } from "@/temporal/client";
import type { DocCategory, Document } from "@prisma/client";

import type { OperationResponse } from "@/temporal/types";
import { processWorkflowError } from "@/temporal/utils";
import type {
  ListDocumentsInput,
  CreateDocumentInput,
  GetDocumentInput,
  DeleteDocumentInput,
  DownloadDocumentInput,
  UpdateDocumentInput,
} from "./workflows";
import {
  listDocumentsWorkflow,
  getDocumentWorkflow,
  createDocumentWorkflow,
  updateDocumentWorkflow,
  deleteDocumentWorkflow,
  downloadDocumentWorkflow,
} from "./workflows";

export async function listDocumentsOp(input: {
  userId: string;
  homeId: string;
  searchQuery?: string;
  category?: DocCategory;
}): Promise<OperationResponse<Document[]>> {
  const { userId, homeId, searchQuery, category } = input;

  try {
    const client = await getTemporalClient();

    const workflowInput: ListDocumentsInput = {
      userId,
      homeId,
      searchQuery,
      category,
    };

    const handle = await client.workflow.start(listDocumentsWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `list-documents-${homeId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to list documents");
  }
}

export async function createDocumentOp(input: {
  userId: string;
  homeId: string;
  file: File;
  title: string;
  description: string | null;
  category: DocCategory;
  tags: string[];
}): Promise<OperationResponse<Document>> {
  const { userId, homeId, file, title, description, category, tags } = input;

  try {
    if (!file) {
      return {
        data: null,
        status: 400,
        error: "No file provided",
      };
    }

    // Convert file to buffer array for workflow serialization
    const buffer = Buffer.from(await file.arrayBuffer());

    const client = await getTemporalClient();

    const workflowInput: CreateDocumentInput = {
      userId,
      homeId,
      title: title || file.name,
      description: description || null,
      fileName: file.name,
      fileBuffer: Array.from(buffer),
      mimeType: file.type,
      category,
      tags,
    };

    const handle = await client.workflow.start(createDocumentWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `create-document-${homeId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to create document");
  }
}

export async function getDocumentOp(input: {
  userId: string;
  documentId: string;
}): Promise<OperationResponse<Document>> {
  const { userId, documentId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: GetDocumentInput = {
      userId,
      documentId,
    };

    const handle = await client.workflow.start(getDocumentWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `get-document-${documentId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to get document");
  }
}

export async function updateDocumentOp(
  input: UpdateDocumentInput
): Promise<OperationResponse<Document>> {
  const { userId, documentId } = input;
  try {
    const client = await getTemporalClient();

    const handle = await client.workflow.start(updateDocumentWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `update-document-${documentId}-${userId}-${Date.now()}`,
      args: [input],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    return processWorkflowError(error, "Failed to update document");
  }
}

export async function deleteDocumentOp(input: {
  userId: string;
  documentId: string;
}): Promise<OperationResponse<{ success: boolean }>> {
  const { userId, documentId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: DeleteDocumentInput = {
      userId,
      documentId,
    };

    const handle = await client.workflow.start(deleteDocumentWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `delete-document-${documentId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to delete document");
  }
}

export async function downloadDocumentOp(input: {
  userId: string;
  documentId: string;
}): Promise<
  OperationResponse<{
    document: Document;
    fileBuffer: number[];
  }>
> {
  const { userId, documentId } = input;
  try {
    const client = await getTemporalClient();

    const workflowInput: DownloadDocumentInput = {
      userId,
      documentId,
    };

    const handle = await client.workflow.start(downloadDocumentWorkflow, {
      taskQueue: TASK_QUEUE,
      workflowId: `download-document-${documentId}-${userId}-${Date.now()}`,
      args: [workflowInput],
    });

    const result = await handle.result();
    return result;
  } catch (error) {
    // This catches system errors (network, Temporal failures, etc.)
    return processWorkflowError(error, "Failed to download document");
  }
}
