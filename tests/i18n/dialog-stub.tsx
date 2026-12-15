// Test-only stand-in for the Radix dialog, which renders through a portal and
// therefore produces no static markup. Open dialogs render inline instead.
import type { ReactNode } from "react";
type P = { children?: ReactNode; className?: string; [k: string]: unknown };
export const Dialog = ({ open, children }: P & { open?: boolean }) =>
  open ? <div data-dialog="">{children}</div> : null;
export const DialogContent = ({ children, className }: P) => (
  <div className={className}>{children}</div>
);
export const DialogHeader = ({ children }: P) => <div>{children}</div>;
export const DialogTitle = ({ children }: P) => <h2>{children}</h2>;
export const DialogDescription = ({ children }: P) => <p>{children}</p>;
export const DialogFooter = ({ children }: P) => <div>{children}</div>;
export const DialogClose = ({ children }: P) => <>{children}</>;
export const DialogTrigger = ({ children }: P) => <>{children}</>;
