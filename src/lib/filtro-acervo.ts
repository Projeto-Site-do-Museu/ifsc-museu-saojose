interface FichaPesquisavel {
  text: string;
  colecao?: string | null;
  tags?: string | null;
  descricao?: string | null;
  numeroInventario?: string | null;
  artista?: string | null;
  material?: string | null;
}

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function indexarFicha<T extends FichaPesquisavel>(item: T) {
  const filtros = new Map<string, string>();
  for (const campo of [item.colecao, item.tags]) {
    for (const valor of (campo || '').split(/[,;|]/)) {
      const chave = normalizar(valor);
      if (!chave) continue;
      if (['armas', 'armamento', 'armamentos'].includes(chave)) {
        filtros.set('armamento', 'Armamento');
      } else {
        filtros.set(chave, valor.trim());
      }
    }
  }
  const texto = normalizar([item.text, item.numeroInventario, item.artista, item.material,
    item.descricao, item.colecao, item.tags, ...filtros.keys()].join(' '));
  return { item, filtros, texto };
}

export function filtrarFichas<T extends FichaPesquisavel>(
  fichas: ReturnType<typeof indexarFicha<T>>[], selecionados: string[], busca: string,
) {
  const termos = normalizar(busca).split(/[\s+]+/).filter(Boolean);
  return fichas.filter(({ filtros, texto }) =>
    selecionados.every(chave => filtros.has(chave)) && termos.every(termo => texto.includes(termo)),
  ).map(ficha => ficha.item);
}
