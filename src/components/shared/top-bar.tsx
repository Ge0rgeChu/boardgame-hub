"use client";
import type { ReactNode } from "react";
import { ArrowLeft, BookOpen, Wifi, WifiOff } from "lucide-react";
import { common } from "@/lib/i18n/common";
import { useT } from "@/lib/i18n/react";

/** The mark and name at the left of the top bar. It is a button when it leads somewhere. */
export function Brand({
  icon,
  name,
  note,
  label,
  onClick,
  disabled,
  heading,
}: {
  icon: ReactNode;
  name: string;
  /** A short line after the name, such as the edition or the mode being played. */
  note?: string;
  /** Spoken name of where the button goes. */
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Render the name as the page's h1 (the hub, which has no other title). */
  heading?: boolean;
}) {
  const body = (
    <>
      {icon}
      {heading ? <h1>{name}</h1> : <strong>{name}</strong>}
      {note && <span>{note}</span>}
    </>
  );
  return onClick ? (
    <button className="ui-brand" onClick={onClick} aria-label={label} disabled={disabled}>
      {body}
    </button>
  ) : (
    <div className="ui-brand">{body}</div>
  );
}

/** The bar at the top of every page: the brand, then status, links, sound and language. */
export function TopBar({ brand, children }: { brand: ReactNode; children?: ReactNode }) {
  return (
    <header className="ui-topbar">
      {brand}
      <div className="ui-topbar-actions">{children}</div>
    </header>
  );
}

/** A text link in the top bar, with an icon. Give `href` for a real link, `onClick` otherwise. */
export function TopLink({
  icon,
  label,
  onClick,
  href,
  disabled,
}: {
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}) {
  const body = (
    <>
      {icon}
      <span>{label}</span>
    </>
  );
  return href ? (
    <a className="ui-toplink" href={href}>
      {body}
    </a>
  ) : (
    <button className="ui-toplink" onClick={onClick} disabled={disabled} aria-label={label}>
      {body}
    </button>
  );
}

/** The rules link every top bar has. */
export function RulesLink({ onClick }: { onClick: () => void }) {
  return (
    <TopLink icon={<BookOpen size={17} />} label={useT(common)("nav.rules")} onClick={onClick} />
  );
}

/** Back to the list of games. */
export function HallLink(to: { onClick?: () => void; href?: string; disabled?: boolean }) {
  return <TopLink icon={<ArrowLeft size={16} />} label={useT(common)("nav.hall")} {...to} />;
}

/** Whether this table is in touch with the server. Shown only while seated at a table. */
export function ConnectionStatus({ online }: { online: boolean }) {
  const t = useT(common);
  return (
    <span
      className="ui-status"
      data-state={online ? "online" : "offline"}
      title={online ? undefined : t("conn.lost")}
    >
      {online ? <Wifi size={16} /> : <WifiOff size={16} />}
      <span>{t(online ? "conn.online" : "conn.reconnecting")}</span>
    </span>
  );
}
