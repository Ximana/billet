import { describe, expect, it } from 'vitest';
import { ordenarSessoes, resumirFormato, resumirSessoes } from '@/utilitarios/sessoes';

const s = (data: string, horaInicio: string, horaFim: string, local: string) => ({ data, horaInicio, horaFim, local });

describe('resumirSessoes', () => {
  it('uma sessão', () => {
    expect(resumirSessoes([s('2030-05-10', '09:00', '17:00', 'Luanda')])).toEqual({ local: 'Luanda', dataInicio: '2030-05-10', dataFim: undefined, horario: '09h00 - 17h00' });
  });
  it('vários dias com o mesmo horário e local', () => {
    expect(resumirSessoes([s('2030-05-11', '09:00', '15:00', 'Intercontinental'), s('2030-05-10', '09:00', '15:00', 'Intercontinental')]))
      .toEqual({ local: 'Intercontinental', dataInicio: '2030-05-10', dataFim: '2030-05-11', horario: '09h00 - 15h00' });
  });
  it('horários e locais diferentes', () => {
    const r = resumirSessoes([s('2030-05-10', '09:00', '12:00', 'Luanda'), s('2030-05-12', '18:00', '22:00', 'Benguela')]);
    expect(r).toMatchObject({ local: 'Vários locais', horario: 'Vários horários', dataFim: '2030-05-12' });
  });
});

it('ordenarSessoes não altera o original', () => {
  const a = [s('2030-05-12', '09:00', '10:00', 'x'), s('2030-05-10', '09:00', '10:00', 'x')];
  expect(ordenarSessoes(a)[0].data).toBe('2030-05-10');
  expect(a[0].data).toBe('2030-05-12');
});

describe('resumirFormato', () => {
  it('mantém o formato quando é igual em todas as sessões', () => {
    expect(resumirFormato(['Presencial', 'Presencial'])).toBe('Presencial');
    expect(resumirFormato(['Online'])).toBe('Online');
  });
  it('mistura de formatos vira «Híbrido»', () => {
    expect(resumirFormato(['Presencial', 'Presencial', 'Online'])).toBe('Híbrido');
    expect(resumirFormato(['Online', 'Híbrido'])).toBe('Híbrido');
  });
});
