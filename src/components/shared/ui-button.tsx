import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** primary: the one main action; secondary: the others; quiet: text only; danger: destructive. */
  kind?: "primary" | "secondary" | "quiet" | "danger";
  /** prominent: entry pages and dialog submits; compact: dense rows (grows on touch screens). */
  size?: "standard" | "prominent" | "compact";
  /** Fill the width of the container. */
  block?: boolean;
};

/** The one button every game uses. */
export function UiButton({
  kind = "secondary",
  size = "standard",
  block = false,
  type = "button",
  className,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={className ? `ui-button ${className}` : "ui-button"}
      data-kind={kind}
      data-size={size}
      data-block={block}
      {...rest}
    />
  );
}
