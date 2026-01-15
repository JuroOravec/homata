"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc/react";

interface DeleteDocumentButtonProps {
  workspaceId: string;
  homeId: string;
  documentId: string;
  documentName: string;
}

export function DeleteDocumentButton({
  workspaceId,
  homeId,
  documentId,
  documentName,
}: DeleteDocumentButtonProps) {
  const router = useRouter();
  const t = useTranslations("documents");
  const tCommon = useTranslations("common");

  const [open, setOpen] = useState(false);

  const deleteMutation = trpc.documents.delete.useMutation({
    onSuccess: () => {
      toast.success(t("documentDeleted"));
      setOpen(false);
      router.refresh();
    },
    onError: () => {
      toast.error(t("failedToDeleteDocument"));
    },
  });

  function handleDelete() {
    if (deleteMutation.isPending) return;

    deleteMutation.mutate({ workspaceId, homeId, documentId });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("deleteDocument")}</DialogTitle>
          <DialogDescription>
            {t("deleteDocumentConfirm", { name: documentName })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {tCommon("cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? tCommon("deleting") : tCommon("delete")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
