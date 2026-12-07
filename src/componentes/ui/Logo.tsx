import Image from 'next/image';

/** Logótipo da Billet (PNG com fundo transparente, fornecido pela marca). `branco` para fundos escuros, `azul` para claros. */
export function Logo({ cor = 'branco', prioridade = false }: { cor?: 'branco' | 'azul'; prioridade?: boolean }) {
  return (
    <Image
      src={`/imagens/logo-${cor}.png`}
      alt="Billet"
      width={773}
      height={224}
      priority={prioridade}
      className="logo__imagem"
      sizes="220px"
    />
  );
}
