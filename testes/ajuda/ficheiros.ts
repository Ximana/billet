/** PNG 1×1 válido. As imagens carregadas passam por sharp, que rejeita bytes que não sejam uma imagem a sério. */
export const PNG_1X1 = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='),
  (c) => c.charCodeAt(0),
);

export const imagemPng = (nome = 'capa.png') => new File([PNG_1X1], nome, { type: 'image/png' });
