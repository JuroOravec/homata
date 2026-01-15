"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Upload, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc/react";
import { getRoute } from "@/routes";
import type { DocCategory } from "@prisma/client";
import { readFileAsDataURL } from "@/app/(dashboard)/utils";

const FormFields = {
  TITLE: "title",
  DESCRIPTION: "description",
  CATEGORY: "category",
  TAGS: "tags",
} as const;

interface UploadDocumentFormProps {
  workspaceId: string;
  homeSlug: string;
  homeId: string;
  categories: DocCategory[];
}

export function UploadDocumentForm({ workspaceId, homeSlug, homeId, categories }: UploadDocumentFormProps) {
  const router = useRouter();
  const t = useTranslations("documents");
  const tCommon = useTranslations("common");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const documentsRoute = getRoute("/[workspaceId]/[homeSlug]/documents", {
    params: { workspaceId, homeSlug },
  });

  const createDocumentMutation = trpc.documents.create.useMutation({
    onSuccess: () => {
      toast.success(t("documentUploaded"));
      router.push(documentsRoute);
      router.refresh();
    },
    onError: (err) => {
      toast.error(err.message || t("uploadFailed"));
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);

      // Create preview for images
      if (file.type.startsWith("image/")) {
        readFileAsDataURL(file, (result) => {
          setPreview(result);
        });
      } else {
        setPreview(null);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (file.type.startsWith("image/")) {
        readFileAsDataURL(file, (result) => {
          setPreview(result);
        });
      } else {
        setPreview(null);
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const addTag = () => {
    if (createDocumentMutation.isPending) return;

    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    if (createDocumentMutation.isPending) return;

    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleFileInputClick = () => {
    if (createDocumentMutation.isPending) return;

    fileInputRef.current?.click();
  };

  const handleRemoveFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (createDocumentMutation.isPending) return;

    setSelectedFile(null);
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;

    e.preventDefault();
    if (createDocumentMutation.isPending) return;
    addTag();
  };

  const handleRemoveTag = (tag: string) => {
    if (createDocumentMutation.isPending) return;

    removeTag(tag);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Prevent double submission
    if (createDocumentMutation.isPending) return;

    if (!selectedFile) {
      toast.error(t("pleaseSelectFile"));
      return;
    }

    const formData = new FormData(e.currentTarget);
    const title = formData.get(FormFields.TITLE) as string;
    const description = formData.get(FormFields.DESCRIPTION) as string;
    const category = formData.get(FormFields.CATEGORY) as DocCategory;

    if (!title || !category) {
      toast.error(t("titleAndCategoryRequired"));
      return;
    }

    // Convert file to base64
    readFileAsDataURL(selectedFile, (result) => {
      const base64Data = result.split(",")[1]; // Remove data:type;base64, prefix

      createDocumentMutation.mutate({
        workspaceId,
        homeId,
        title,
        description: description || null,
        fileName: selectedFile.name,
        fileData: base64Data,
        mimeType: selectedFile.type,
        category,
        tags,
      });
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">{t("uploadDocument")}</h1>
        <p className="text-muted-foreground">{t("uploadDocumentDescription")}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* File Upload */}
        <Card>
          <CardHeader>
            <CardTitle>{t("selectFile")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${createDocumentMutation.isPending
                ? "opacity-50 cursor-not-allowed"
                : "hover:border-primary cursor-pointer"
                }`}
              onClick={handleFileInputClick}
            >
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                className="hidden"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                disabled={createDocumentMutation.isPending}
              />
              {preview ? (
                <div className="space-y-4">
                  <img
                    src={preview}
                    alt="Preview"
                    className="max-h-64 mx-auto rounded-lg"
                  />
                  <p className="text-sm text-muted-foreground">
                    {selectedFile?.name}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRemoveFile}
                    disabled={createDocumentMutation.isPending}
                  >
                    <X className="mr-2 h-4 w-4" />
                    {tCommon("remove")}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">
                      {t("clickToUpload")} {tCommon("or")} {t("dragAndDrop")}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {t("supportedFormats")}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Document Details */}
        <Card>
          <CardHeader>
            <CardTitle>{t("documentDetails")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={FormFields.TITLE}>{t("title")} *</Label>
              <Input
                name={FormFields.TITLE}
                placeholder={t("documentTitlePlaceholder")}
                required
                disabled={createDocumentMutation.isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={FormFields.DESCRIPTION}>{t("description")}</Label>
              <Textarea
                name={FormFields.DESCRIPTION}
                placeholder={t("documentDescriptionPlaceholder")}
                rows={3}
                disabled={createDocumentMutation.isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={FormFields.CATEGORY}>{t("category")} *</Label>
              <Select name={FormFields.CATEGORY} required disabled={createDocumentMutation.isPending}>
                <SelectTrigger>
                  <SelectValue placeholder={t("selectCategory")} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {t(`categories.${cat}` as any)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor={FormFields.TAGS}>{t("tags")}</Label>
              <div className="flex gap-2">
                <Input
                  name={FormFields.TAGS}
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagInputKeyDown}
                  placeholder={t("addTagPlaceholder")}
                  disabled={createDocumentMutation.isPending}
                />
                <Button
                  type="button"
                  onClick={addTag}
                  variant="outline"
                  disabled={createDocumentMutation.isPending}
                >
                  {tCommon("add")}
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm bg-muted"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="ml-1 hover:text-destructive disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled={createDocumentMutation.isPending}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(documentsRoute)}
            disabled={createDocumentMutation.isPending}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            type="submit"
            disabled={!selectedFile || createDocumentMutation.isPending}
          >
            {createDocumentMutation.isPending ? tCommon("uploading") : t("upload")}
          </Button>
        </div>
      </form>
    </div>
  );
}

