/**
 * Português de Portugal a partir do de Angola: Acordo Ortográfico de 1990 e vocabulário local.
 * Assim não é preciso repetir o dicionário. Para um texto que as regras não resolvam, acrescente-o em `ptPT`.
 */
const REGRAS: [RegExp, string][] = [
  // Ortografia
  [/([Aa])ct(u|iv)/g, '$1t$2'],
  [/([Rr])eactiv/g, '$1eativ'],
  [/([Dd])irect/g, '$1iret'],
  [/([Ss])ecç/g, '$1eç'],
  [/([Ss])elecc/g, '$1elec'],
  [/([Ee])fect(u|iv)/g, '$1fet$2'],
  [/([Ee])spectácul/g, '$1spetácul'],
  [/([Ii])ncorrect/g, '$1ncorret'],
  // Vocabulário
  [/Ingresso/g, 'Bilhete'],
  [/ingresso/g, 'bilhete'],
  [/INGRESSO/g, 'BILHETE'],
  [/Cadastro/g, 'Registo'],
  [/cadastro/g, 'registo'],
  [/Cadastr/g, 'Regist'],
  [/cadastr/g, 'regist'],
  [/Cachê/g, 'Cachet'],
  [/cachê/g, 'cachet'],
];

export const paraPortugal = (texto: string) => REGRAS.reduce((s, [de, para]) => s.replace(de, para), texto);
