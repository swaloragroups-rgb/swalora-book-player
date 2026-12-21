// Minimal PDF writer: one full-page JPEG per slide. Avoids both a PDF
// dependency and the print dialog (which popup blockers can stop).

const PAGE_W = 960;
const PAGE_H = 540;

export function jpegsToPdf(jpegDataUrls: string[], pixelWidth: number, pixelHeight: number): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let length = 0;

  const write = (data: string | Uint8Array<ArrayBuffer>) => {
    const bytes = typeof data === "string" ? encoder.encode(data) : data;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, ...body: (string | Uint8Array<ArrayBuffer>)[]) => {
    offsets[id] = length;
    write(`${id} 0 obj\n`);
    body.forEach(write);
    write("\nendobj\n");
  };

  // Objects: 1 catalog, 2 page tree, then page + contents + image for every slide.
  const count = 2 + jpegDataUrls.length * 3;
  const kids = jpegDataUrls.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
  write("%PDF-1.4\n");
  object(1, "<</Type/Catalog/Pages 2 0 R>>");
  object(2, `<</Type/Pages/Count ${jpegDataUrls.length}/Kids[${kids}]>>`);
  jpegDataUrls.forEach((url, i) => {
    const id = 3 + i * 3;
    const jpeg = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
    const content = `q ${PAGE_W} 0 0 ${PAGE_H} 0 0 cm /Im Do Q`;
    object(
      id,
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PAGE_W} ${PAGE_H}]/Resources<</XObject<</Im ${id + 2} 0 R>>>>/Contents ${id + 1} 0 R>>`,
    );
    object(id + 1, `<</Length ${content.length}>>stream\n${content}\nendstream`);
    object(
      id + 2,
      `<</Type/XObject/Subtype/Image/Width ${pixelWidth}/Height ${pixelHeight}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>stream\n`,
      jpeg,
      "\nendstream",
    );
  });

  const xref = length;
  write(`xref\n0 ${count + 1}\n0000000000 65535 f \n`);
  for (let id = 1; id <= count; id++) write(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  write(`trailer\n<</Size ${count + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(chunks, { type: "application/pdf" });
}
