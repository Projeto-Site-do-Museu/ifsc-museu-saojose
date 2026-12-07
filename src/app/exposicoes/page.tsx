import { prisma } from '@/lib/prisma';
import SeletorModelo from '@/components/SeletorModelo';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const fichas = await prisma.acervo.findMany({
    where: { ativo: true, OR: [{ modelo3d: { not: null } }, { midias: { some: { ativo: true, tipo: 'modelo3d' } } }] },
    select: { titulo: true, modelo3d: true, midias: {
      where: { ativo: true, tipo: 'modelo3d' }, orderBy: { ordem: 'asc' }, select: { url: true },
    } },
    orderBy: { titulo: 'asc' },
  });
  const modelos = fichas.flatMap(ficha => {
    const urls = [...new Set([ficha.modelo3d, ...ficha.midias.map(m => m.url)].filter((url): url is string => Boolean(url)))];
    return urls.map((url, i) => ({ nome: urls.length > 1 ? `${ficha.titulo} (${i + 1})` : ficha.titulo, url }));
  });
  for (const [nome, arquivo] of [['Zoólito', 'zoolito.glb'], ['Machado', 'machado.glb']]) {
    modelos.push({ nome, url: '/modelos-3d/' + arquivo });
  }
  return <SeletorModelo modelos={modelos} />;
}
