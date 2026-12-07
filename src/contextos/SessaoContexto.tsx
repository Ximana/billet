'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { pedirApi } from '@/servicos/api';
import type { Utilizador } from '@/tipos';
import { COOKIE_PISTA, lerCookie, lerPista } from '@/utilitarios/pista';

interface DadosRegisto { nome: string; email: string; contacto: string; palavraPasse: string }

interface ValorSessao {
  utilizador: Utilizador | null;
  /** false até o navegador ler a sessão: o cabeçalho mostra um espaço reservado em vez de «Entrar» (sem saltos). */
  pronta: boolean;
  entrar: (email: string, palavraPasse: string) => Promise<void>;
  registar: (dados: DadosRegisto) => Promise<void>;
  sair: () => Promise<void>;
  /** Volta a pedir o estado ao servidor (ex.: depois de confirmar o email). */
  actualizar: () => Promise<void>;
}

const SessaoContexto = createContext<ValorSessao | null>(null);

/**
 * As páginas públicas são servidas de cache, sem dados do utilizador. Por isso a sessão é lida aqui:
 * primeiro da «pista» (cookie legível, instantâneo) e depois confirmada pelo servidor. Visitantes anónimos
 * não fazem nenhum pedido extra.
 */
export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [utilizador, setUtilizador] = useState<Utilizador | null>(null);
  const [pronta, setPronta] = useState(false);

  useEffect(() => {
    let activo = true;
    const pista = lerPista(lerCookie(COOKIE_PISTA));
    if (pista) {
      setUtilizador({ id: '', email: '', nome: pista.nome, papel: pista.papel, emailVerificado: pista.emailVerificado });
      pedirApi<Utilizador | null>('/api/auth/eu').then((u) => activo && setUtilizador(u)).catch(() => {});
    }
    setPronta(true);
    return () => { activo = false; };
  }, []);

  const entrar = useCallback(async (email: string, palavraPasse: string) => {
    setUtilizador(await pedirApi<Utilizador>('/api/auth/entrar', { metodo: 'POST', corpo: { email, palavraPasse } }));
  }, []);
  const registar = useCallback(async (dados: DadosRegisto) => {
    setUtilizador(await pedirApi<Utilizador>('/api/auth/registar', { metodo: 'POST', corpo: dados }));
  }, []);
  const sair = useCallback(async () => {
    await pedirApi('/api/auth/sair', { metodo: 'POST' });
    setUtilizador(null);
  }, []);
  const actualizar = useCallback(async () => {
    setUtilizador(await pedirApi<Utilizador | null>('/api/auth/eu'));
  }, []);

  const valor = useMemo(() => ({ utilizador, pronta, entrar, registar, sair, actualizar }), [utilizador, pronta, entrar, registar, sair, actualizar]);
  return <SessaoContexto.Provider value={valor}>{children}</SessaoContexto.Provider>;
}

export function useSessao(): ValorSessao {
  const ctx = useContext(SessaoContexto);
  if (!ctx) throw new Error('useSessao deve ser usado dentro de <ProvedorSessao>.');
  return ctx;
}
