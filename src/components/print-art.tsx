import { withBase } from "@/lib/base-path";
import type { ImgHTMLAttributes } from "react";

type Print = "avalon" | "world" | "isle";
type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "width" | "height"> & {
  art: Print;
  alt: string;
  sizes: string;
};

/** Display copies of the existing artwork; the full original remains the fallback. */
export function PrintArt({ art, alt, sizes, decoding = "async", ...props }: Props) {
  return (
    <img
      {...props}
      src={withBase(`/${art}-print.webp`)}
      srcSet={[320, 640, 960]
        .map((width) => withBase(`/artwork/${art}-print-${width}.webp ${width}w`))
        .concat(withBase(`/${art}-print.webp 1200w`))
        .join(", ")}
      sizes={sizes}
      alt={alt}
      width={1200}
      height={800}
      decoding={decoding}
    />
  );
}
