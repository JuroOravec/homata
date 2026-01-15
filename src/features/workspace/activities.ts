import type { Prisma, Workspace, WorkspaceRole } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import type { OperationResponse } from "@/temporal/types";
import type { WorkspaceUserWithWorkspace } from "./types";

export interface ListWorkspacesInput {
  userId: string;
}

export interface CreateWorkspaceInput {
  userId: string;
  name: string;
}

export interface UpdateWorkspaceInput {
  userId: string;
  workspaceId: string;
  name?: string;
}

export interface DeleteWorkspaceInput {
  userId: string;
  workspaceId: string;
}

export interface GetWorkspaceInput {
  userId: string;
  workspaceId: string;
}

/**
 * Role priority for workspace sorting (higher number = higher priority)
 */
const WORKSPACE_ROLE_PRIORITY: Record<WorkspaceRole, number> = {
  OWNER: 3,
  ADMIN: 2,
  MEMBER: 1,
};

/**
 * Get all workspaces a user is a member of, sorted by role priority
 * (OWNER > ADMIN > MEMBER)
 */
export async function listWorkspaces(
  input: ListWorkspacesInput
): Promise<OperationResponse<WorkspaceUserWithWorkspace[]>> {
  const { userId } = input;
  const workspaceUsers = await prisma.workspaceUser.findMany({
    where: { userId },
    include: {
      workspace: true,
    },
  });

  // Sort by custom priority (OWNER > ADMIN > MEMBER)
  const sortedWorkspaces = workspaceUsers.sort((a, b) => {
    return WORKSPACE_ROLE_PRIORITY[b.role] - WORKSPACE_ROLE_PRIORITY[a.role];
  });

  return {
    data: sortedWorkspaces,
    status: 200,
    error: null,
  };
}

export async function getWorkspace(
  input: GetWorkspaceInput
): Promise<OperationResponse<WorkspaceUserWithWorkspace>> {
  const { userId, workspaceId } = input;
  const workspaceUser = await prisma.workspaceUser.findFirst({
    where: {
      workspaceId,
      userId,
    },
    include: {
      workspace: true,
    },
  });

  if (!workspaceUser) {
    return {
      data: null,
      status: 404,
      error: "Workspace not found or access denied",
    };
  }

  return {
    data: workspaceUser,
    status: 200,
    error: null,
  };
}

export async function createWorkspace(
  input: CreateWorkspaceInput
): Promise<OperationResponse<WorkspaceUserWithWorkspace>> {
  const { userId, name } = input;

  // Create workspace and add user as OWNER
  const workspace = await prisma.workspace.create({
    data: {
      name,
      users: {
        create: {
          userId,
          role: "OWNER",
        },
      },
    },
    include: {
      users: {
        where: { userId },
        include: {
          workspace: true,
        },
      },
    },
  });

  const workspaceUser = workspace.users[0];
  if (!workspaceUser) {
    return {
      data: null,
      status: 500,
      error: "Failed to create workspace user",
    };
  }

  return {
    data: workspaceUser,
    status: 200,
    error: null,
  };
}

export async function updateWorkspace(
  input: UpdateWorkspaceInput
): Promise<OperationResponse<Workspace>> {
  const { userId, workspaceId, name } = input;

  // Verify user has access to workspace
  const workspaceUser = await prisma.workspaceUser.findFirst({
    where: {
      workspaceId,
      userId,
    },
  });

  if (!workspaceUser) {
    return {
      data: null,
      status: 404,
      error: "Workspace not found or access denied",
    };
  }

  // Only OWNER and ADMIN can update workspace
  if (workspaceUser.role !== "OWNER" && workspaceUser.role !== "ADMIN") {
    return {
      data: null,
      status: 403,
      error: "Insufficient permissions to update workspace",
    };
  }

  const updateData: Prisma.WorkspaceUpdateInput = {
    ...(name !== undefined ? { name } : null),
  };

  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data: updateData,
  });

  return {
    data: workspace,
    status: 200,
    error: null,
  };
}

export async function deleteWorkspace(
  input: DeleteWorkspaceInput
): Promise<OperationResponse<{ success: boolean }>> {
  const { userId, workspaceId } = input;

  // Verify user has access and is OWNER
  const workspaceUser = await prisma.workspaceUser.findFirst({
    where: {
      workspaceId,
      userId,
    },
  });

  if (!workspaceUser) {
    return {
      data: null,
      status: 404,
      error: "Workspace not found or access denied",
    };
  }

  // Only OWNER can delete workspace
  if (workspaceUser.role !== "OWNER") {
    return {
      data: null,
      status: 403,
      error: "Only workspace owner can delete the workspace",
    };
  }

  await prisma.workspace.delete({
    where: { id: workspaceId },
  });

  return {
    data: { success: true },
    status: 200,
    error: null,
  };
}
