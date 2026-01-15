import type { HomeRole, HomeType, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { generateHomeSlug } from "@/features/home/utils";
import type { OperationResponse } from "@/temporal/types";
import type { HomeUserWithHome } from "./types";

export interface CreateHomeInput {
  userId: string;
  workspaceId: string;
  name: string;
  address?: string | null;
  type: HomeType;
  role?: HomeRole;
}

export interface UpdateHomeInput {
  userId: string;
  homeId: string;
  name?: string;
  address?: string | null;
  type?: HomeType;
}

/**
 * Role priority for home sorting (higher number = higher priority)
 */
const HOME_ROLE_PRIORITY: Record<HomeRole, number> = {
  OWNER: 3,
  MEMBER: 2,
  GUEST: 1,
};

/**
 * Get all homes in a workspace that a user has access to, sorted by role priority
 * (OWNER > MEMBER > GUEST)
 */
export async function listHomes(input: {
  workspaceId: string;
  userId: string;
}): Promise<OperationResponse<HomeUserWithHome[]>> {
  const { workspaceId, userId } = input;

  const homeUsers = await prisma.homeUser.findMany({
    where: {
      home: { workspaceId },
      workspaceUser: { userId },
    },
    include: {
      home: true,
    },
  });

  // Sort by custom priority (OWNER > MEMBER > GUEST)
  const sortedHomeUsers = homeUsers.sort((a, b) => {
    return HOME_ROLE_PRIORITY[b.role] - HOME_ROLE_PRIORITY[a.role];
  });

  return {
    data: sortedHomeUsers,
    status: 200,
    error: null,
  };
}

/**
 * Ensure a slug is unique within a workspace
 *
 * If the slug already exists, appends a number (e.g., "my-home-2")
 */
export async function ensureUniqueHomeSlug(input: {
  baseSlug: string;
  workspaceId: string;
  excludeHomeId?: string;
}): Promise<string> {
  const { baseSlug, workspaceId, excludeHomeId } = input;

  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const existing = await prisma.home.findFirst({
      where: {
        slug,
        workspaceId,
        ...(excludeHomeId ? { id: { not: excludeHomeId } } : {}),
      },
    });

    if (!existing) {
      return slug;
    }

    slug = `${baseSlug}-${counter}`;
    counter++;
  }
}

export async function getHome(input: {
  userId: string;
  homeId: string;
}): Promise<OperationResponse<HomeUserWithHome>> {
  const { userId, homeId } = input;

  const homeUserResult = await _verifyHomeUserAccess({
    homeId,
    userId,
    neededRoles: null,
  });
  if (homeUserResult.error) return homeUserResult;

  return {
    data: homeUserResult.data!,
    status: 200,
    error: null,
  };
}

export async function getHomeBySlug(input: {
  userId: string;
  homeSlug: string;
}): Promise<OperationResponse<HomeUserWithHome>> {
  const { userId, homeSlug } = input;

  // Check if user has access to this home
  const homeUser = await prisma.homeUser.findFirst({
    where: {
      home: { slug: homeSlug },
      workspaceUser: { userId },
    },
    include: {
      home: true,
    },
  });

  if (!homeUser) {
    return {
      data: null,
      status: 404,
      error: "Home not found or access denied",
    };
  }

  // Then delegate to getHome to ensure access is verified
  return getHome({ userId, homeId: homeUser.homeId });
}

export async function createHome(
  input: CreateHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  const { userId, name, address, type, workspaceId, role } = input;

  // Verify user has access to workspace and get their workspaceUserId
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

  const baseSlug = generateHomeSlug(name);
  const uniqueSlug = await ensureUniqueHomeSlug({
    baseSlug,
    workspaceId,
  });

  // Get all workspace users to create GUEST entries for them
  const allWorkspaceUsers = await prisma.workspaceUser.findMany({
    where: { workspaceId },
    select: { id: true },
  });
  const otherWorkspaceUsers = allWorkspaceUsers.filter(
    (wu) => wu.id !== workspaceUser.id
  );

  // Use a transaction to create home and all HomeUser entries atomically
  const homeWithHomeUser = await prisma.$transaction(async (tx) => {
    // Create the home with the owner
    const home = await tx.home.create({
      data: {
        name,
        slug: uniqueSlug,
        address,
        type,
        workspaceId,
        users: {
          create: {
            workspaceUserId: workspaceUser.id,
            role: role || "OWNER",
          },
        },
      },
      // Include all data so we can construct HomeWithHomeUser
      include: {
        users: {
          where: {
            workspaceUserId: workspaceUser.id,
          },
          include: {
            home: true,
          },
        },
      },
    });

    // Create GUEST entries for all other workspace users (excluding the owner)
    // NOTE: If we wanted to make the Homes private, visible only to the owner
    //       and needing to invite other users to the home, we can do that by disabling this.
    if (otherWorkspaceUsers.length > 0) {
      await tx.homeUser.createMany({
        data: otherWorkspaceUsers.map((wu) => ({
          homeId: home.id,
          workspaceUserId: wu.id,
          role: "GUEST",
        })),
      });
    }

    return home;
  });

  // Map the home with homeUser to HomeUserWithHome format
  const homeUserWithHome = homeWithHomeUser.users[0]!;

  return {
    data: homeUserWithHome,
    status: 200,
    error: null,
  };
}

export async function updateHome(
  input: UpdateHomeInput
): Promise<OperationResponse<HomeUserWithHome>> {
  const { userId, homeId, name, address, type } = input;

  const homeUserResult = await _verifyHomeUserAccess({
    homeId,
    userId,
    neededRoles: ["OWNER"],
  });
  if (homeUserResult.error) return homeUserResult;

  const homeUser = homeUserResult.data!;
  const existingHome = homeUser.home;

  const updateData: Prisma.HomeUpdateInput = {
    ...(address !== undefined ? { address } : null),
    ...(name !== undefined ? { name } : null),
    ...(type !== undefined ? { type } : null),
  };

  // Regenerate slug if name changed
  if (name && name !== existingHome.name) {
    const baseSlug = generateHomeSlug(name);
    updateData.slug = await ensureUniqueHomeSlug({
      baseSlug,
      workspaceId: existingHome.workspaceId,
      excludeHomeId: homeId,
    });
  }

  // Update the home
  await prisma.home.update({
    where: { id: homeId },
    data: updateData,
  });

  // Fetch the updated homeUser with home to get the latest data
  const homeUserWithHome = await prisma.homeUser.findFirst({
    where: {
      homeId,
      workspaceUser: { userId },
    },
    include: {
      home: true,
    },
  });

  if (!homeUserWithHome) {
    return {
      data: null,
      status: 404,
      error: "Home not found or access denied",
    };
  }

  return {
    data: homeUserWithHome,
    status: 200,
    error: null,
  };
}

export async function deleteHome(input: {
  userId: string;
  homeId: string;
}): Promise<OperationResponse<{ success: boolean }>> {
  const { userId, homeId } = input;

  const homeUserResult = await _verifyHomeUserAccess({
    homeId,
    userId,
    neededRoles: ["OWNER"],
  });
  if (homeUserResult.error) return homeUserResult;

  await prisma.home.delete({
    where: { id: homeId },
  });

  return {
    data: { success: true },
    status: 200,
    error: null,
  };
}

/**
 * Internal helper function to verify user has access to a home.
 * Returns HomeUserWithHome if access is granted, otherwise returns an error response.
 */
async function _verifyHomeUserAccess(input: {
  homeId: string;
  userId: string;
  neededRoles: HomeRole[] | null;
}): Promise<OperationResponse<HomeUserWithHome>> {
  const homeUser = await prisma.homeUser.findFirst({
    where: {
      homeId: input.homeId,
      workspaceUser: { userId: input.userId },
    },
    include: {
      home: true,
    },
  });

  if (!homeUser) {
    return {
      data: null,
      status: 404,
      error: "Home not found or access denied",
    };
  }

  if (input.neededRoles && !input.neededRoles.includes(homeUser.role)) {
    return {
      data: null,
      status: 403,
      error: `Insufficient permissions to perform this action`,
    };
  }

  return {
    data: homeUser,
    status: 200,
    error: null,
  };
}
