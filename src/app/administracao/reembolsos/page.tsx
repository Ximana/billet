import type { Metadata } from 'next';
import { BotaoAccao } from '@/componentes/administracao/BotaoAccao';
import { exigirAdminPagina } from '@/servidor/autenticacao/sessao';
import { listarReembolsos } from '@/servidor/servicos/administracao';
import { formatarDataHora, formatarKz } from '@/utilitarios/formatar';

export const metadata: Metadata = { title: 'Reembolsos' };

export default async function PaginaReembolsos() {
  await exigirAdminPagina('/administracao/reembolsos');
  const pedidos = await listarReembolsos();
  return (
    <>
      <p className="admin__nota">
        Pagamentos confirmados depois de a reserva expirar e sem lugares livres. Faça o reembolso junto do fornecedor de pagamentos e depois marque-o aqui: o cliente é avisado por email.
      </p>
      {pedidos.length === 0 ? <p className="vazio">Não há reembolsos.</p> : (
        <div className="tabela-rolavel">
          <table className="tabela">
            <thead><tr><th>Data</th><th>Cliente</th><th>Pedido</th><th>Pagamento</th><th>Valor</th><th>Estado</th><th /></tr></thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.id}>
                  <td>{formatarDataHora(p.criadoEm)}</td>
                  <td>{p.cliente.nome}<br /><small>{p.cliente.email} · {p.cliente.contacto}</small></td>
                  <td>{p.itens.map((i) => <div key={i}>{i}</div>)}</td>
                  <td>{p.pagamento
                    ? <>{p.pagamento.metodo === 'REFERENCIA' ? `Ref. ${p.pagamento.referencia}` : `Express ${p.pagamento.telemovel}`}<br /><small>{p.pagamento.referenciaExterna}</small></>
                    : '—'}</td>
                  <td>{formatarKz(p.total)}</td>
                  <td><span className={`etiqueta etiqueta--${p.estado === 'REEMBOLSAR' ? 'aviso' : 'ok'}`}>{p.estado === 'REEMBOLSAR' ? 'A reembolsar' : 'Reembolsado'}</span></td>
                  <td>{p.estado === 'REEMBOLSAR' && (
                    <BotaoAccao url={`/api/admin/pedidos/${p.id}/reembolsar`} rotulo="Marcar reembolsado" confirmacao="Confirma que o reembolso já foi efectuado ao cliente?" />
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
