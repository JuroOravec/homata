import { type Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { ensureUniqueHomeSlug } from "@/features/home/activities";
import { generateHomeSlug } from "@/features/home/utils";
import { validateModelFields } from "@/lib/validators";
import { type OperationResponse } from "@/temporal/types";
import { RegisterUserZod } from "./validators";

export interface RegisterUserOutput {
  id: string;
  email: string;
  name: string | null;
}

export async function checkUserExists(email: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { email },
  });
  return !!user;
}

export async function hashUserPassword(password: string): Promise<string> {
  return hashPassword(password);
}

// TODO - REFACTOR THIS, SO THAT WE CALL `createWorkspace` and `createHome` directly
// TODO - REFACTOR THIS, SO THAT WE CALL `createWorkspace` and `createHome` directly
// TODO - REFACTOR THIS, SO THAT WE CALL `createWorkspace` and `createHome` directly

// TODO - Go over other features and add validation to create/update ops.

export async function createUserWithWorkspace(
  input: {
    name: string | null;
    email: string;
    passwordHash: string;
  }
): Promise<OperationResponse<RegisterUserOutput>> {
  const firstName = input.name?.split(" ")[0] || input.email.split("@")[0];

  const userData: Prisma.UserCreateInput = {
    email: input.email,
    name: input.name,
    passwordHash: input.passwordHash,
  };

  // Validate the user data
  const validationResult = validateModelFields(userData, RegisterUserZod, {
    allowPartial: false,
    allowExtra: false,
  });
  if (validationResult.error) {
    return validationResult;
  }

  // Use a transaction to create user, workspace, workspaceUser, home, and homeUser
  const result = await prisma.$transaction(async (tx) => {
    // Step 1: Create user with workspace and workspaceUser
    const user = await tx.user.create({
      data: {
        ...userData,
        workspaces: {
          create: {
            role: "OWNER",
            workspace: {
              create: {
                name: `${firstName}'s workspace`,
              },
            },
          },
        },
      },
      include: {
        workspaces: {
          include: {
            workspace: true,
          },
        },
      },
    });

    // Step 2: Get the created workspaceUser and workspace
    const workspaceUser = user.workspaces[0];
    const workspace = workspaceUser.workspace;

    // Step 3: Create default home for the workspace
    //         We call ensureUniqueHomeSlug to generate a unique slug for the home
    const homeName = "My Home";
    const baseSlug = generateHomeSlug(homeName);
    const uniqueSlug = await ensureUniqueHomeSlug({
      baseSlug,
      workspaceId: workspace.id,
    });

    const home = await tx.home.create({
      data: {
        name: homeName,
        slug: uniqueSlug,
        type: "PRIMARY",
        workspaceId: workspace.id,
      },
    });

    // Step 4: Create HomeUser linking the workspaceUser to the home
    await tx.homeUser.create({
      data: {
        homeId: home.id,
        workspaceUserId: workspaceUser.id,
        role: "OWNER",
      },
    });

    return user;
  });

  return {
    data: {
      id: result.id,
      email: result.email,
      name: result.name,
    },
    status: 200,
    error: null,
  };
}
