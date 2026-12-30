import { json } from '@/servidor/http';
import { verificarSaude } from '@/servidor/saude';

export const dynamic = 'force-dynamic';

/** Para o monitor de disponibilidade: 200 quando tudo está bem, 503 caso contrário. Não revela pormenores. */
export async function GET() {
  const s = await verificarSaude();
  return json(s, s.ok ? 200 : 503, { 'Cache-Control': 'no-store' });
}
