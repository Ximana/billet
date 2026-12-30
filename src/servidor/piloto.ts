import 'server-only';

/**
 * Lançamento gradual: com `ORGANIZADORES_PILOTO` definido (emails separados por vírgulas),
 * só essas contas e os administradores criam eventos. Vazio: aberto a todos.
 */
export function organizadoresPiloto(): string[] {
  return (process.env.ORGANIZADORES_PILOTO ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
}

export function podeCriarEventos(u: { email: string; papel: string }): boolean {
  const lista = organizadoresPiloto();
  return lista.length === 0 || u.papel === 'ADMIN' || lista.includes(u.email.toLowerCase());
}
