import { deflateRawSync } from 'node:zlib';

const TABELA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();

export function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABELA[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Cria um ficheiro ZIP (usado pelo .xlsx). Sem dependências: método «deflate». */
export function criarZip(ficheiros: { nome: string; dados: Uint8Array }[]): Buffer {
  const partes: Buffer[] = [];
  const central: Buffer[] = [];
  let posicao = 0;
  for (const f of ficheiros) {
    const nome = Buffer.from(f.nome, 'utf8');
    const original = Buffer.from(f.dados);
    const comprimido = deflateRawSync(original);
    const crc = crc32(original);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10); local.writeUInt16LE(0x21, 12); // data/hora fixas (1980-01-01)
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(comprimido.length, 18); local.writeUInt32LE(original.length, 22);
    local.writeUInt16LE(nome.length, 26); local.writeUInt16LE(0, 28);
    partes.push(local, nome, comprimido);

    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
    c.writeUInt16LE(0, 12); c.writeUInt16LE(0x21, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(comprimido.length, 20); c.writeUInt32LE(original.length, 24);
    c.writeUInt16LE(nome.length, 28); c.writeUInt32LE(posicao, 42);
    central.push(c, nome);
    posicao += local.length + nome.length + comprimido.length;
  }
  const dirCentral = Buffer.concat(central);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0); fim.writeUInt16LE(ficheiros.length, 8); fim.writeUInt16LE(ficheiros.length, 10);
  fim.writeUInt32LE(dirCentral.length, 12); fim.writeUInt32LE(posicao, 16);
  return Buffer.concat([...partes, dirCentral, fim]);
}
