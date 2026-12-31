// Turns result cards drawn on the page into image and PDF files.
import { CARD_SIZE } from '@/components/ResultCardCanvas';

/** Width and height in CSS pixels of a card drawn for export; the scale below multiplies it. */
export const EXPORT_NODE_SIZE = CARD_SIZE / 2;
/** 3176 x 3176 px: the high-res template 1:1. */
const PNG_SCALE = 4;
/** 2382 x 2382 px: over 300 dpi on A4, at about a third of the file size. */
const PDF_SCALE = 3;

const renderCard = async (node: HTMLElement, pixelRatio: number, type: string): Promise<Blob> => {
  const { toBlob } = await import('html-to-image');
  const options = {
    pixelRatio,
    width: EXPORT_NODE_SIZE,
    height: EXPORT_NODE_SIZE,
    type,
    quality: 0.92,
    backgroundColor: '#ffffff',
  };
  // Safari paints embedded images only from the second render on.
  if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) await toBlob(node, options);
  const blob = await toBlob(node, options);
  if (!blob) throw new Error('Empty image');
  return blob;
};

export const cardToPng = (node: HTMLElement) => renderCard(node, PNG_SCALE, 'image/png');

const A4 = { width: 595.28, height: 841.89 };
const MARGIN = 28.35; // 10 mm

/** A PDF with one JPEG per A4 page, as wide as the margins allow and centred. */
const imagesToPdf = async (images: Blob[], pixels: number): Promise<Blob> => {
  const encoder = new TextEncoder();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let length = 0;
  const write = (data: string | Uint8Array<ArrayBuffer>) => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, dictionary: string, stream?: Uint8Array<ArrayBuffer>) => {
    offsets[id] = length;
    write(`${id} 0 obj\n${dictionary}\n`);
    if (stream) {
      write('stream\n');
      write(stream);
      write('\nendstream\n');
    }
    write('endobj\n');
  };

  // Objects: 1 catalog, 2 page list, then page, drawing and image of every card.
  const pageId = (i: number) => 3 + i * 3;
  const side = A4.width - 2 * MARGIN;
  write('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => `${pageId(i)} 0 R`).join(' ')}] >>`);
  for (const [i, image] of images.entries()) {
    const id = pageId(i);
    const drawing = encoder.encode(`q ${side} 0 0 ${side} ${MARGIN} ${(A4.height - side) / 2} cm /Card Do Q`);
    const jpeg = new Uint8Array(await image.arrayBuffer());
    object(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.width} ${A4.height}] /Contents ${id + 1} 0 R /Resources << /XObject << /Card ${id + 2} 0 R >> >> >>`
    );
    object(id + 1, `<< /Length ${drawing.length} >>`, drawing);
    object(
      id + 2,
      `<< /Type /XObject /Subtype /Image /Width ${pixels} /Height ${pixels} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,
      jpeg
    );
  }
  const start = length;
  write(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  offsets.slice(1).forEach((offset) => write(`${String(offset).padStart(10, '0')} 00000 n \n`));
  write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
};

/** One PDF with a page per card, in the given order. The cards are drawn one by one to spare memory. */
export const cardsToPdf = async (nodes: HTMLElement[], onProgress: (done: number) => void): Promise<Blob> => {
  const images: Blob[] = [];
  for (const node of nodes) {
    images.push(await renderCard(node, PDF_SCALE, 'image/jpeg'));
    onProgress(images.length);
  }
  return imagesToPdf(images, EXPORT_NODE_SIZE * PDF_SCALE);
};

export const fileSlug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
