/* eslint-disable @typescript-eslint/no-explicit-any */
import type { GetServerSideProps } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import {
  Plus,
  FileText,
  Image,
  File,
  Download,
  Search,
} from "lucide-react";
import type { DocCategory, Document } from "@prisma/client";

import { DOCUMENT_CATEGORIES } from "@/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { listDocumentsOp } from "@/features/documents/operations";
import { getRoute, type RouteConfigEntry } from "@/routes";
import { validateDashboardAccess, type DashboardParams } from "@/app/(dashboard)/validation";
import { DeleteDocumentButton } from "./delete-button";
import DashboardLayout from "@/components/layout/dashboard-layout";

// Query parameter types for this route
export interface DocumentsPageQuery {
  search?: string;
  category?: string;
}

// Register route configuration
declare module "@/routes" {
  interface RouteConfig {
    "/[workspaceId]/[homeSlug]/documents": RouteConfigEntry<{
      query?: DocumentsPageQuery;
      params: {
        workspaceId: string;
        homeSlug: string;
      };
    }>;
  }
}

interface DocumentsPageProps extends DashboardParams {
  homeId: string;
  documents: Document[];
  categories: DocCategory[];
  searchQuery?: string;
  category?: string;
}

// See https://nextjs.org/docs/pages/api-reference/functions/get-server-side-props
export const getServerSideProps = (async (context) => {
  const validation = await validateDashboardAccess(context);
  if (validation.error) {
    return validation.error;
  }

  const { userId, workspaceId, homeSlug, homeId } = validation.result;

  const searchQuery = Array.isArray(context.query.search)
    ? context.query.search[0]
    : context.query.search;
  const category = Array.isArray(context.query.category)
    ? context.query.category[0]
    : context.query.category;

  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS
  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS
  // TODO - HANDLE OP PROPERLY IN GET_SERVER_SIDE_PROPS AND CONVERT TO PROPS

  const documentsResult = await listDocumentsOp({
    userId,
    homeId,
    searchQuery,
    category: category as DocCategory | undefined,
  });
  if (documentsResult.error) {
    throw new Error(documentsResult.error);
  }

  return {
    props: {
      workspaceId,
      homeSlug,
      homeId,
      searchQuery,
      category,
      documents: documentsResult.data ?? [],
      categories: DOCUMENT_CATEGORIES,
    },
  }
}) satisfies GetServerSideProps<DocumentsPageProps, Partial<DashboardParams>>

export default async function DocumentsPage({
  workspaceId,
  homeSlug,
  homeId,
  searchQuery,
  category,
  documents,
  categories,
}: DocumentsPageProps) {
  const t = await getTranslations("documents");
  const tCommon = await getTranslations("common");

  const uploadRoute = getRoute("/[workspaceId]/[homeSlug]/documents/upload", {
    params: { workspaceId, homeSlug },
  });
  const documentsRoute = getRoute("/[workspaceId]/[homeSlug]/documents", {
    params: { workspaceId, homeSlug },
  });

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith("image/")) return Image;
    if (mimeType.includes("pdf")) return FileText;
    return File;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("sk-SK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  };

  const docsWithFileIcons = documents.map((doc) => {
    return {
      doc,
      FileIcon: getFileIcon(doc.mimeType),
    };
  });

  return (
    <DashboardLayout workspaceId={workspaceId} homeSlug={homeSlug}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <Button asChild>
            <Link href={uploadRoute}>
              <Plus className="mr-2 h-4 w-4" />
              {t("upload")}
            </Link>
          </Button>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <form className="relative flex-1" action={documentsRoute} method="GET">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="search"
              placeholder={t("searchDocuments")}
              defaultValue={searchQuery}
              className="pl-10"
            />
            {category && (
              <input type="hidden" name="category" value={category} />
            )}
          </form>
          <div className="flex flex-wrap gap-2">
            <Link
              href={documentsRoute}
              className={`px-3 py-1 rounded-full text-sm ${!category
                ? "bg-primary text-primary-foreground"
                : "bg-muted hover:bg-muted/80"
                }`}
            >
              {tCommon("all")}
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat}
                href={getRoute("/[workspaceId]/[homeSlug]/documents", {
                  params: { workspaceId, homeSlug },
                  query: {
                    category: cat,
                    ...(searchQuery ? { search: searchQuery } : {}),
                  },
                })}
                className={`px-3 py-1 rounded-full text-sm ${category === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted hover:bg-muted/80"
                  }`}
              >
                {t(`categories.${cat}` as any)}
              </Link>
            ))}
          </div>
        </div>

        {docsWithFileIcons.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">
                {searchQuery || category
                  ? t("noDocumentsFound")
                  : t("noDocumentsYet")}
              </p>
              <Button asChild>
                <Link href={uploadRoute}>
                  <Plus className="mr-2 h-4 w-4" />
                  {t("upload")}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {docsWithFileIcons.map(({ doc, FileIcon }) => (
              <Card key={doc.id} className="group">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <FileIcon className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium truncate">{doc.title}</h3>
                      <p className="text-sm text-muted-foreground truncate">
                        {doc.fileName}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">
                          {formatFileSize(doc.fileSize)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatDate(doc.uploadedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <Badge variant="secondary">
                      {t(`categories.${doc.category}` as any)}
                    </Badge>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" asChild>
                        <a
                          href={`/api/documents/${doc.id}/download`}
                          download={doc.fileName}
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </Button>
                      <DeleteDocumentButton
                        workspaceId={workspaceId}
                        homeId={homeId}
                        documentId={doc.id}
                        documentName={doc.title}
                      />
                    </div>
                  </div>

                  {doc.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {doc.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-xs bg-muted px-2 py-0.5 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                      {doc.tags.length > 3 && (
                        <span className="text-xs text-muted-foreground">
                          +{doc.tags.length - 3} {tCommon("more")}
                        </span>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
