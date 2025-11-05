"use client";

import { useToast } from "@/hooks/useToast";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

export function Toaster() {
  const { toasts, dismiss } = useToast();
  const openToasts = toasts.filter((toast) => toast.open);

  return (
    <ToastProvider>
      {toasts.length > 1 && openToasts.length > 1 && (
        <div className="fixed top-4 right-4 z-[101] flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => dismiss()}
            className="text-xs bg-background_alt/95 backdrop-blur-sm border-border text-primary hover:bg-background_alt h-7 px-2"
          >
            <X className="h-3 w-3 mr-1" />
            Close All ({openToasts.length})
          </Button>
        </div>
      )}
      {toasts.map(function ({
        id,
        title,
        description,
        action,
        progress,
        ...props
      }) {
        return (
          <Toast key={id} {...props} progress={progress}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
