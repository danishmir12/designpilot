"use client";
// Turns uploaded files into screen images ready for storage and for Claude vision.
// - PNG/JPG: kept as-is unless too large (>4.5 MB or a side >7900 px), then re-encoded as JPEG.
// - PDF: each page rendered to a JPEG at ~1600 px wide.

export type PreparedScreen = {
  name: string;
  blob: Blob;
  mime: string;
  ext: string;
  width: number;
  height: number;
  sourceFile: string;
  sourcePage: number | null;
};

const MAX_BYTES = 4.5 * 1024 * 1024;
const MAX_SIDE = 7900;

const baseName = (f: string) => f.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not encode image"))), type, quality),
  );
}

async function prepareImage(file: File): Promise<PreparedScreen> {
  const bmp = await createImageBitmap(file);
  let { width, height } = bmp;
  const tooBig = file.size > MAX_BYTES || Math.max(width, height) > MAX_SIDE;
  if (!tooBig) {
    bmp.close();
    const isPng = file.type === "image/png";
    return { name: baseName(file.name), blob: file, mime: file.type, ext: isPng ? "png" : "jpg", width, height, sourceFile: file.name, sourcePage: null };
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  width = Math.round(width * scale);
  height = Math.round(height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  let q = 0.9;
  let blob = await canvasToBlob(canvas, "image/jpeg", q);
  while (blob.size > MAX_BYTES && q > 0.5) {
    q -= 0.1;
    blob = await canvasToBlob(canvas, "image/jpeg", q);
  }
  return { name: baseName(file.name), blob, mime: "image/jpeg", ext: "jpg", width, height, sourceFile: file.name, sourcePage: null };
}

async function preparePdf(file: File, onPage?: (n: number, total: number) => void): Promise<PreparedScreen[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  const out: PreparedScreen[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    onPage?.(i, doc.numPages);
    const page = await doc.getPage(i);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(4, 1600 / base.width);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.min(Math.round(viewport.height), MAX_SIDE);
    await page.render({ canvas, viewport }).promise;
    const blob = await canvasToBlob(canvas, "image/jpeg", 0.9);
    out.push({
      name: doc.numPages > 1 ? `${baseName(file.name)} p${i}` : baseName(file.name),
      blob,
      mime: "image/jpeg",
      ext: "jpg",
      width: canvas.width,
      height: canvas.height,
      sourceFile: file.name,
      sourcePage: i,
    });
    page.cleanup();
  }
  await task.destroy();
  return out;
}

export async function prepareFiles(files: File[], onStatus?: (msg: string) => void) {
  const out: PreparedScreen[] = [];
  for (const f of files) {
    if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
      out.push(...(await preparePdf(f, (n, t) => onStatus?.(`Splitting ${f.name}: page ${n} of ${t}`))));
    } else if (/^image\/(png|jpe?g)$/.test(f.type)) {
      onStatus?.(`Preparing ${f.name}`);
      out.push(await prepareImage(f));
    }
  }
  return out;
}
