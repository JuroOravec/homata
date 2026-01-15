import { createSafeRoute } from "next-safe-route";
import { z } from "zod";
import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { toSyncHandler } from "@/lib/route";
import { downloadDocumentOp } from "@/features/documents/operations";
import { DocumentZod } from "@/features/documents/validators";
import { type RouteConfigEntry } from "@/routes";
import { operationErrorToJsonResponse } from "@/temporal/utils";

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/api/documents/[id]/download": RouteConfigEntry<{
      query?: never;
      params: { id: string };
    }>;
  }
}

/**
 * Document Download Endpoint (REST API)
 *
 * This endpoint handles file downloads for user documents.
 * It returns the document file as a binary response with appropriate
 * HTTP headers for browser download behavior.
 *
 * Why REST instead of tRPC:
 * - Returns binary data (files), not JSON - tRPC is optimized for JSON responses
 * - Direct browser download links work seamlessly with REST endpoints
 * - Simple anchor tag with download attribute works natively: <a href="/api/..." download>
 * - Proper HTTP headers (Content-Type, Content-Disposition, Content-Length) for file handling
 * - More efficient - direct binary transfer without base64 encoding overhead
 * - Better UX - works with right-click "Save As", browser download managers, etc.
 *
 * The endpoint:
 * 1. Authenticates the user
 * 2. Fetches document metadata and file buffer via operations
 * 3. Returns binary file with proper headers for download
 *
 * This endpoint uses `next-safe-route` for type-safe path parameter validation.
 * The document ID is validated to ensure it's a non-empty string. See
 * `docs/ROUTE_VALIDATION.md` for more information.
 */

// Create the safe route handler
const safeRouteHandler = createSafeRoute()
  .params(
    z.object({
      documentId: DocumentZod.id,
    })
  )
  .handler(async (request, context) => {
    // context.params is fully typed and validated
    // documentId is guaranteed to be a non-empty string
    const { documentId } = context.params;

    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const response = await downloadDocumentOp({
      userId: session.user.id,
      documentId,
    });
    if (response.error) {
      return operationErrorToJsonResponse(response);
    }

    if (!response.data) {
      return NextResponse.json({ error: "No data returned" }, { status: 500 });
    }

    // Convert array back to buffer for response
    const fileBuffer = Buffer.from(response.data.fileBuffer);

    return new NextResponse(new Uint8Array(fileBuffer), {
      headers: {
        "Content-Type": response.data.document.mimeType,
        "Content-Disposition": `attachment; filename="${encodeURIComponent(
          response.data.document.fileName
        )}"`,
        "Content-Length": String(fileBuffer.length),
      },
    });
  });

// Wrap for Next.js 16 compatibility (params are Promises in Next.js 16)
export const GET = toSyncHandler(safeRouteHandler);
