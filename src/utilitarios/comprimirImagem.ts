/**
 * Reduz uma imagem no navegador antes de a enviar (máx. 1600 px, WebP/JPEG).
 * Fotos de telemóvel passam de vários MB para algumas centenas de KB. Se algo falhar ou o resultado não for
 * mais pequeno, devolve o ficheiro original (o servidor valida e prepara tudo de qualquer forma).
 */
export async function comprimirImagem(ficheiro: File, ladoMaximo = 1600): Promise<File> {
  const tipo = ficheiro.type;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(tipo) || ficheiro.size < 300 * 1024) return ficheiro;
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return ficheiro;
  try {
    const bitmap = await createImageBitmap(ficheiro, { imageOrientation: 'from-image' });
    const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * escala));
    canvas.height = Math.max(1, Math.round(bitmap.height * escala));
    const ctx = canvas.getContext('2d');
    if (!ctx) return ficheiro;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    // Safari ainda não codifica WebP no canvas (devolve PNG): nesse caso tenta JPEG, salvo PNGs (podem ter transparência).
    const formatos = tipo === 'image/png' ? ['image/webp'] : ['image/webp', 'image/jpeg'];
    for (const formato of formatos) {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, formato, 0.85));
      if (blob && blob.type === formato) {
        if (blob.size >= ficheiro.size) return ficheiro;
        const ext = formato === 'image/webp' ? 'webp' : 'jpg';
        return new File([blob], `${ficheiro.name.replace(/\.[^.]+$/, '')}.${ext}`, { type: formato, lastModified: Date.now() });
      }
    }
  } catch {
    /* formato não descodificável no navegador: envia o original */
  }
  return ficheiro;
}
