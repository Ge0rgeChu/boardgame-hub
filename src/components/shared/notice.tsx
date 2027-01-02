"use client";
import { useEffect } from "react";
import { WifiOff } from "lucide-react";
import { Toaster, toast } from "sonner";
import { common } from "@/lib/i18n/common";
import { useT } from "@/lib/i18n/react";

const CONNECTION = "ui-connection";

/** Copies an invite link and says so. If the browser refuses, it shows the room code instead. */
export function useCopyInvite() {
  const t = useT(common);
  return async (url: string, code: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("invite.copied"));
    } catch {
      toast(t("invite.failed", { code }));
    }
  };
}

/**
 * The one place a game's short messages appear: below the top bar, over the page, so nothing
 * moves when one arrives. While `lost` is set it also holds the connection note, which stays
 * until the table is back in touch with the server.
 */
export function Toasts({ lost = false }: { lost?: boolean }) {
  const t = useT(common),
    text = t("conn.lost");
  useEffect(() => {
    if (lost)
      toast(text, {
        id: CONNECTION,
        duration: Infinity,
        dismissible: false,
        closeButton: false,
        icon: <WifiOff size={16} />,
      });
  }, [lost, text]);
  useEffect(() => {
    if (lost) return () => void toast.dismiss(CONNECTION);
  }, [lost]);
  return (
    <Toaster
      position="top-center"
      offset={{ top: 76 }}
      mobileOffset={{ top: 76 }}
      duration={6000}
      expand
      containerAriaLabel={t("notice.label")}
      style={{ ["--width" as string]: "440px" }}
    />
  );
}
