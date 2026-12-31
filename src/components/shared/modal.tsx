"use client";
import type { ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

/** The one dialog every game uses. `locked` removes every way to dismiss it. */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
  locked = false,
  className = "",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
  locked?: boolean;
  className?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && !locked && onClose()}>
      <DialogContent
        className={`isle-dialog ${wide ? "wide-dialog" : ""} ${className}`}
        showCloseButton={!locked}
        onEscapeKeyDown={(e) => locked && e.preventDefault()}
        onInteractOutside={(e) => locked && e.preventDefault()}
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className={description ? undefined : "sr-only"}>
          {description || title}
        </DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}
