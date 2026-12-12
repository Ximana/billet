/** Listas e rótulos de «Lugares para evento», partilhados entre servidor e interface. */
import type { EstadoEspaco } from '@/tipos';

export const TIPOS_ESPACO = [
  'Salão de festas', 'Auditório', 'Casa de espectáculos', 'Hotel / Resort', 'Espaço ao ar livre', 'Pavilhão / Estádio',
  'Restaurante / Bar', 'Centro de conferências', 'Quinta / Jardim', 'Outro',
] as const;

export const COMODIDADES = [
  'Estacionamento', 'Ar condicionado', 'Som e iluminação', 'Palco', 'Cozinha / Catering', 'Gerador', 'Wi-Fi',
  'Segurança', 'Acessibilidade', 'Casas de banho', 'Camarins', 'Mesas e cadeiras',
] as const;

export const PROVINCIAS = [
  'Bengo', 'Benguela', 'Bié', 'Cabinda', 'Cuando', 'Cubango', 'Cuanza Norte', 'Cuanza Sul', 'Cunene', 'Huambo', 'Huíla',
  'Icolo e Bengo', 'Luanda', 'Lunda Norte', 'Lunda Sul', 'Malanje', 'Moxico', 'Moxico Leste', 'Namibe', 'Uíge', 'Zaire',
] as const;

export const MAX_IMAGENS_ESPACO = 8;
export const PRECO_MINIMO_ESPACO = 1_000;
export const PRECO_MAXIMO_ESPACO = 500_000_000;

export const ROTULO_ESPACO: Record<EstadoEspaco, string> = {
  PENDENTE: 'Em análise', PUBLICADO: 'Publicado', RECUSADO: 'Recusado', ARQUIVADO: 'Arquivado',
};
