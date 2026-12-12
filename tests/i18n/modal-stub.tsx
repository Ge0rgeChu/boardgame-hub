// Test-only stand-in for the Radix modal, which renders through a portal and
// therefore produces no static markup. Open modals render inline instead.
import type { ReactNode } from "react";
export function Modal({
  open,
  title,
  description,
  children,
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
  if (!open) return null;
  return (
    <div data-modal="">
      <h2>{title}</h2>
      <p>{description || title}</p>
      {children}
    </div>
  );
}
