import { PrismaClient } from '@prisma/client';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const db = new PrismaClient();
const root = path.resolve('public');
async function photo(reference) {
  if (!reference) return null;
  const file = path.resolve(root, reference.startsWith('/') ? reference.slice(1) : 'imgs/' + reference);
  if (!file.startsWith(root + path.sep)) return null;
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return null;
  return '/' + path.relative(root, file).split(path.sep).map(encodeURIComponent).join('/');
}

try {
  const catalog = JSON.parse((await readFile('public/data/gallery.json', 'utf8')).replace(/^\uFEFF/, ''));
  const records = [];
  for (const item of catalog) {
    const urls = new Set();
    for (const ref of [item.imagemCapa, ...(item.fotosAdicionais || [])]) {
      const url = await photo(ref);
      if (url) urls.add(url);
    }
    records.push({
      titulo: item.nome, numeroInventario: item.numeroInventario,
      tags: item.tags?.join(', '), artista: item.artista, colecao: item.colecao, localizacao: item.localizacao,
      periodo: item.periodo, dataProducao: item.dataProducao, material: item.material,
      tecnica: item.tecnica, contextoHistorico: item.contextoHistorico,
      altura: item.dimensoes?.altura, largura: item.dimensoes?.largura, profundidade: item.dimensoes?.profundidade,
      cidadeOrigem: item.localOrigem?.cidade, estadoOrigem: item.localOrigem?.estado, paisOrigem: item.localOrigem?.pais,
      imagem: [...urls][0], ordem: item.id,
      midias: { create: [...urls].map((url, ordem) => ({url, ordem, tipo:'imagem'})) },
    });
  }
  await db.$transaction(async tx => {
    if (await tx.acervo.count()) {
      console.log('O banco já tem fichas. A carga para demonstração foi ignorada.');
      return;
    }
    const user = await tx.usuario.upsert({where:{email:'catalogo-local@localhost.invalid'},update:{},
      create:{nome:'Catálogo local',email:'catalogo-local@localhost.invalid',role:'import',ativo:false,senhaHash:'disabled'}});
    for (const data of records) await tx.acervo.create({data:{...data,usuarioId:user.id}});
    console.log(records.length + ' fichas importadas do catálogo local.');
  }, {timeout:120000,isolationLevel:'Serializable'});
} finally { await db.$disconnect(); }
