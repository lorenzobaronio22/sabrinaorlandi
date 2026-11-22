import type { ImageMetadata } from 'astro';

const images = import.meta.glob<{ default: ImageMetadata }>('./*', { eager: true });

export function siteImage(filename: string): ImageMetadata {
  const image = images[`./${filename}`];
  if (!image) throw new Error(`Immagine locale mancante: ${filename}`);
  return image.default;
}
