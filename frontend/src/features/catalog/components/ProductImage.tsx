import type { ImgHTMLAttributes } from 'react'
import { cx } from '../../../ui'

export const PLACEHOLDER_SRC = '/img/placeholder.webp'

/** Product photo that falls back to the placeholder (once) if the file is missing. */
export function ProductImage({
  src,
  alt,
  className,
  ...rest
}: ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string }) {
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={(e) => {
        const img = e.currentTarget
        // Guard against an endless error loop if the placeholder itself fails.
        if (!img.src.endsWith(PLACEHOLDER_SRC)) img.src = PLACEHOLDER_SRC
      }}
      className={cx('aspect-square w-full bg-cream-dark object-cover', className)}
      {...rest}
    />
  )
}
