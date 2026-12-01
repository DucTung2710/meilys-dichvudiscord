import * as React from "react"
import { useTranslation } from "react-i18next"
import { AlertTriangle } from "lucide-react"

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface ConfirmDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    title?: React.ReactNode
    description?: React.ReactNode
    confirmLabel?: React.ReactNode
    cancelLabel?: React.ReactNode
    /** Style the confirm button as a destructive action. */
    destructive?: boolean
    /** Disable the buttons while an async confirm is running. */
    busy?: boolean
    onConfirm: () => void
}

export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel,
    cancelLabel,
    destructive = false,
    busy = false,
    onConfirm,
}: ConfirmDialogProps) {
    const { t } = useTranslation()

    return (
        <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
            <DialogContent showCloseButton={false} className="sm:max-w-sm">
                <DialogHeader className="text-left">
                    <DialogTitle className="flex items-center gap-2">
                        {destructive && (
                            <AlertTriangle className="size-5 text-destructive" />
                        )}
                        {title ??
                            t("common.confirm.title", { defaultValue: "Are you sure?" })}
                    </DialogTitle>
                    {description && (
                        <DialogDescription>{description}</DialogDescription>
                    )}
                </DialogHeader>

                <DialogFooter>
                    <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => onOpenChange(false)}
                    >
                        {cancelLabel ??
                            t("common.confirm.cancel", { defaultValue: "Cancel" })}
                    </Button>
                    <Button
                        variant={destructive ? "destructive" : "default"}
                        disabled={busy}
                        onClick={onConfirm}
                    >
                        {confirmLabel ??
                            t("common.confirm.ok", { defaultValue: "Confirm" })}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
