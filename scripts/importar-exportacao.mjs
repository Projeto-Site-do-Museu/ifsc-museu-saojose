import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdir, readFile, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PrismaClient } from '@prisma/client';

const autor = 'importacao-csv@localhost.invalid';
const demo = 'catalogo-local@localhost.invalid';
const url = nome => '/api/images/' + nome;

async function hashArquivo(arquivo) {
  const hash = createHash('sha256');
  for await (const bloco of createReadStream(arquivo)) hash.update(bloco);
  return hash.digest('hex');
}

async function instalarMidia(pasta, uploads, nome) {
  if (!/^[a-f0-9]{64}\.(webp|glb)$/.test(nome)) throw Error('Nome de mídia inválido');
  const destino = path.join(uploads, nome);
  const origem = path.join(pasta, 'midias', nome);
  const hash = nome.split('.')[0];
  if (await stat(destino).catch(() => null)) {
    if (await hashArquivo(destino) !== hash) throw Error('Mídia existente corrompida: ' + nome);
    return;
  }
  const tmp = destino + '.' + randomUUID();
  try {
    await copyFile(origem, tmp);
    if (await hashArquivo(tmp) !== hash) throw Error('Mídia corrompida: ' + nome);
    await rename(tmp, destino);
  } finally { await rm(tmp, { force: true }); }
}

export async function importar(db, pasta, uploads, substituirDemo = false) {
  const fichas = JSON.parse(await readFile(path.join(pasta, 'catalogo.json'), 'utf8'));
  if (!Array.isArray(fichas) || !fichas.length) throw Error('Catálogo vazio');
  const chaves = new Set();
  const arquivos = new Set();
  for (const { chave, dados, fotos, modelos } of fichas) {
    if (!/^[a-f0-9]{64}$/.test(chave) || chaves.has(chave) || !dados.Nome?.trim()) throw Error('Ficha sem identificação única');
    if (!['yes', 'no'].includes(dados.Add.trim().toLowerCase())) throw Error('Marca Add desconhecida: ' + dados.Nome);
    chaves.add(chave);
    for (const foto of fotos) arquivos.add(foto.foto);
    if (fotos[0]) arquivos.add(fotos[0].miniatura);
    for (const modelo of modelos) arquivos.add(modelo);
  }
  await mkdir(uploads, { recursive: true });
  for (const nome of arquivos) await instalarMidia(pasta, uploads, nome);

  await db.$transaction(async tx => {
    const anteriores = await tx.acervo.findMany({where:{csvId:{not:null}},select:{csvId:true,titulo:true}});
    const ausentes = anteriores.filter(item => !chaves.has(item.csvId));
    if (ausentes.length) throw Error('Fichas anteriores ausentes ou com URL alterada. Revise: ' + ausentes.map(x => x.titulo).join(', '));
    const user = await tx.usuario.upsert({ where:{email:autor}, update:{},
      create:{email:autor,nome:'Exportação do acervo',role:'import',ativo:false,senhaHash:'disabled'} });
    const existentes = await tx.acervo.findMany({where:{csvId:null, ativo:true, usuario:{ email:{not:demo} }},
      select:{linkDrive:true,numeroInventario:true}});
    const links = new Set(existentes.map(x => x.linkDrive).filter(Boolean));
    const inventarios = new Set(existentes.map(x => x.numeroInventario).filter(Boolean));
    for (const [ordem, ficha] of fichas.entries()) {
      const { dados, fotos, modelos } = ficha;
      const campo = nome => dados[nome]?.trim() || null;
      if (links.has(campo('URL')) || inventarios.has(campo('Nº de Inventário'))) throw Error('Correspondência com ficha existente. Revise: ' + dados.Nome);
      const data = {
        titulo:campo('Nome'), colecao:campo('Acervo'), tags:campo('Coleção'),
        numeroInventario:campo('Nº de Inventário'), contextoHistorico:campo('Contexto Historico'),
        dataProducao:campo('Data de Produção'), periodo:campo('Período/Época'),
        material:campo('Material'), tecnica:campo('Técnica'), dimensoesTexto:campo('Dimensões'),
        responsavel:campo('Responsável'), origemTexto:campo('Local de Origem'), doador:campo('Doador'),
        estadoConservacao:campo('Estado de Conservação'), linkDrive:campo('URL'), outrasFontes:campo('URL Adicional'),
        ativo:campo('Add').toLowerCase()==='yes', ordem,
        ...(fotos.length ? {imagemCapa:url(fotos[0].miniatura), imagem:url(fotos[0].foto)} : {}),
        ...(modelos.length ? {modelo3d:url(modelos[0])} : {}),
      };
      const item = await tx.acervo.upsert({where:{csvId:ficha.chave}, update:data,
        create:{...data,csvId:ficha.chave,usuarioId:user.id}, select:{id:true}});
      for (const [tipo, nomes] of [['imagem',fotos.map(x => x.foto)], ['modelo3d',modelos]]) {
        if (!nomes.length) continue;
        const antigas = await tx.acervoMidia.findMany({where:{acervoId:item.id,tipo,notionManaged:true},orderBy:{ordem:'asc'}});
        if (antigas.length === nomes.length && antigas.every((x,i) => x.url===url(nomes[i]) && x.ativo)) continue;
        await tx.acervoMidia.deleteMany({where:{acervoId:item.id,tipo,notionManaged:true}});
        await tx.acervoMidia.createMany({data:nomes.map((nome,i) => ({acervoId:item.id,tipo,url:url(nome),ordem:i,notionManaged:true}))});
      }
    }
    if (substituirDemo) await tx.acervo.updateMany({where:{usuario:{email:demo}},data:{ativo:false}});
  }, {timeout:300000, isolationLevel:'Serializable'});
  return fichas.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const db = new PrismaClient();
  try {
    const total = await importar(db, process.argv[2] || '/importacao', process.env.UPLOAD_DIR || 'uploads', process.argv.includes('--substituir-demo'));
    console.log(total + ' fichas processadas.');
  } finally { await db.$disconnect(); }
}
