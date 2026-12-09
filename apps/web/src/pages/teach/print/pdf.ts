// A4 with one flattened, local canvas per page. No font, network or script dependencies.
export function a4Pdf(images: Blob[], width: number, height: number) {
  if (!images.length || images.some((image) => image.type !== 'image/jpeg' || !image.size)) {
    throw new Error('无法生成打印页。');
  }
  const chunks: BlobPart[] = [];
  const offsets: number[] = [];
  let size = 0;
  function write(data: string | Blob) {
    // All control records are ASCII. Keep image bytes out of string conversions.
    chunks.push(data);
    size += typeof data === 'string' ? data.length : data.size;
  }
  function object(body: string, bytes?: Blob) {
    offsets.push(size);
    write(`${offsets.length} 0 obj\n${body}\n`);
    if (bytes) {
      write('stream\n');
      write(bytes);
      write('\nendstream\n');
    }
    write('endobj\n');
  }
  write('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  const kids = images.map((_, i) => `${3 + 3 * i} 0 R`).join(' ');
  object(`<< /Type /Pages /Kids [${kids}] /Count ${images.length} >>`);
  for (const image of images) {
    const content = new Blob(['q 595.28 0 0 841.89 0 0 cm /Art Do Q']);
    const ref = offsets.length + 2;
    object(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Art ${ref} 0 R >> >> /Contents ${ref + 1} 0 R >>`,
    );
    object(
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /BitsPerComponent 8 /ColorSpace /DeviceRGB /Filter /DCTDecode /Length ${image.size} >>`,
      image,
    );
    object(`<< /Length ${content.size} >>`, content);
  }
  const xref = size;
  const count = offsets.length + 1;
  write(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (const offset of offsets) write(`${String(offset).padStart(10, '0')} 00000 n \n`);
  write(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}
