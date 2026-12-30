/* eslint-disable @next/next/no-img-element -- these files are already small WebP pictures, made for their place */
import { pic } from '@/lib/site/content';

type Props = Omit<React.ComponentProps<'img'>, 'src' | 'alt'> & {
  n?: number;
  src?: string;
  alt?: string;
  eager?: boolean;
};

/** A picture from /assets/tk by number, or any other address. */
export default function Pic({ n, src, alt = '', eager, ...rest }: Props) {
  return (
    <img
      src={src ?? (n === undefined ? undefined : pic(n))}
      alt={alt}
      loading={eager ? undefined : 'lazy'}
      decoding="async"
      {...rest}
    />
  );
}
