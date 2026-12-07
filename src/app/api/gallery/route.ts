import catalogo from '../../../../public/data/gallery.json';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

const fichasLocais = new Map(catalogo.map(ficha => [ficha.id, ficha]));

export async function GET() {
  try {
    const acervos = await prisma.acervo.findMany({
      where: {
        ativo: true,
      },
      select: {
        id: true, titulo: true, descricao: true, imagem: true, imagemCapa: true, colecao: true,
        tags: true, numeroInventario: true, ordem: true, artista: true, material: true,
        usuario: { select: { email: true } },
        midias: {
          where: {
            ativo: true,
            tipo: 'imagem',
          },
          orderBy: {
            ordem: 'asc',
          },
          take: 1,
          select: {
            url: true,
          },
        },
      },
      orderBy: [{ ordem: 'asc' }, { createdAt: 'desc' }],
    });

    const galleryData = acervos.map((acervo) => {
      const thumbnailUrl =
        acervo.imagemCapa || acervo.midias[0]?.url || acervo.imagem;

      const local = acervo.ordem === null ? undefined : fichasLocais.get(acervo.ordem);
      const fichaDemo = acervo.usuario.email === 'catalogo-local@localhost.invalid' &&
        local?.numeroInventario === acervo.numeroInventario ? local : undefined;
      return {
        id: acervo.id,
        img: thumbnailUrl || (fichaDemo?.imagemCapa.startsWith('/') ? fichaDemo.imagemCapa : null),
        text: acervo.titulo,
        colecao: acervo.colecao,
        descricao: acervo.descricao,
        tags: acervo.tags ?? fichaDemo?.tags.join(', ') ?? '',
        numeroInventario: acervo.numeroInventario,
        artista: acervo.artista,
        material: acervo.material,
      };
    });

    return NextResponse.json(galleryData);
  } catch (error) {
    console.error('Erro ao buscar dados da galeria:', error);
    return NextResponse.json(
      { message: 'Erro ao buscar dados da galeria' },
      { status: 500 },
    );
  }
}
