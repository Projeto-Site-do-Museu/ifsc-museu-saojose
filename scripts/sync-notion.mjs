import { PrismaClient } from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, readdir, mkdir, writeFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

async function notion(endpoint, body) {
  const response = await fetch('https://api.notion.com/v1/' + endpoint, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + process.env.NOTION_TOKEN, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw new Error('Notion respondeu HTTP ' + response.status);
  return response.json();
}

export async function readPages(databaseId, request = notion) {
  const database = await request('databases/' + databaseId);
  if (database.data_sources?.length !== 1) throw new Error('Confira a fonte da tabela de acervo.');
  const source = 'data_sources/' + database.data_sources[0].id;
  const schema = await request(source);
  if (schema.properties?.Add?.type !== 'checkbox' || schema.properties?.Nome?.type !== 'title')
    throw new Error('Confira os campos Nome e Add antes de sincronizar.');
  const pages = [];
  let cursor;
  do {
    const batch = await request(source + '/query', {
      filter: { property: 'Add', checkbox: { equals: true } }, page_size: 100, start_cursor: cursor,
    });
    if (!Array.isArray(batch.results) || (batch.has_more && !batch.next_cursor))
      throw new Error('Resposta incompleta da tabela.');
    pages.push(...batch.results);
    cursor = batch.has_more ? batch.next_cursor : null;
  } while (cursor);
  return pages;
}

function text(property) {
  if (!property) return null;
  const value = property[property.type];
  if (property.type === 'select') return value?.name || null;
  if (property.type === 'multi_select') return value.map(item => item.name).join(', ') || null;
  if (property.type === 'date') return value?.start || null;
  if (['title','rich_text'].includes(property.type)) return value.map(item => item.plain_text).join('').trim() || null;
  return ['number','url'].includes(property.type) && value != null ? String(value) : null;
}
function https(value) {
  try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; }
  catch { return null; }
}
export function mapPage(page) {
  const p = page.properties;
  const get = name => text(p[name]);
  if (!page.id || !get('Nome') || !p.Add?.checkbox) throw new Error('Ficha sem identificação, título ou marca de publicação.');
  return {
    data: { notionId: page.id, notionEditedAt: page.last_edited_time, titulo: get('Nome'),
      colecao: get('Coleção'), ...(p.Tags ? { tags: get('Tags') } : {}), localizacao: get('Acervo'), contextoHistorico: get('Contexto Historico') || get('Contexto Histórico'),
      periodo: get('Período/Época'), numeroInventario: get('Nº de Inventário'), material: get('Material'),
      tecnica: get('Técnica'), dataProducao: get('Data de Produção'), linkDrive: https(get('URL')),
      modelo3d: https(get('Modelo 3D')), ativo: true },
    photos: p['Arquivos e mídia']?.files || [], model: p['Modelo 3D']?.files?.[0],
  };
}

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
async function photoIndex() {
  const dir = 'public/imagens/acervo';
  const known = new Map();
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    if (entry.isFile()) known.set(hash(await readFile(path.join(dir, entry.name))), '/imagens/acervo/' + encodeURIComponent(entry.name));
  }
  return known;
}
async function attachment(file, model, known) {
  const url = https(file[file.type]?.url);
  if (!url) return null;
  const ext = path.extname(file.name || new URL(url).pathname).toLowerCase();
  if (model && file.type === 'external') return url;
  if (model && ext !== '.glb') throw new Error('Modelo anexado sem formato GLB. Use um link para o visualizador.');
  if (!model && !['.webp','.jpg','.jpeg','.png','.gif'].includes(ext)) return null;
  if (file.type === 'external') return url;
  const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error('Falha ao ler anexo: HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  const key = hash(bytes);
  if (!model && known.has(key)) return known.get(key);
  const dir = process.env.UPLOAD_DIR || 'uploads';
  await mkdir(dir, {recursive:true});
  const name = key + ext;
  const tmp = path.join(dir, randomUUID() + '.tmp');
  try { await writeFile(tmp, bytes); await rename(tmp, path.join(dir, name)); }
  finally { await rm(tmp, {force:true}); }
  return '/api/images/' + name;
}

export async function sync(db) {
  if (!process.env.NOTION_TOKEN || !process.env.NOTION_DATABASE_ID)
    throw new Error('Configure NOTION_TOKEN e NOTION_DATABASE_ID.');
  const pages = await readPages(process.env.NOTION_DATABASE_ID);
  const existing = await db.acervo.findMany({ where: { notionId: { not: null } },
    select: { notionId: true, notionEditedAt: true, ativo: true } });
  const previous = new Map(existing.map(row => [row.notionId, row]));
  const live = pages.map(page => page.id);
  const changes = [];
  let known;
  for (const page of pages) {
    const old = previous.get(page.id);
    if (old?.ativo && old.notionEditedAt === page.last_edited_time) continue;
    const {data, photos, model} = mapPage(page);
    const images = new Set();
    for (const file of photos) {
      known ??= await photoIndex();
      const url = await attachment(file, false, known);
      if (url) images.add(url);
    }
    if (model) data.modelo3d = await attachment(model, true, new Map());
    changes.push({data, images:[...images]});
  }
  await db.$transaction(async tx => {
    const account = await tx.usuario.upsert({ where:{email:'notion-sync@localhost.invalid'}, update:{},
      create:{email:'notion-sync@localhost.invalid',nome:'Acervo do Notion',ativo:false,role:'integration',senhaHash:'disabled'} });
    for (const {data, images} of changes) {
      let record = await tx.acervo.findUnique({where:{notionId:data.notionId}});
      if (!record && data.numeroInventario) {
        const matches = await tx.acervo.findMany({where:{numeroInventario:data.numeroInventario},take:2});
        if (matches.length === 1 && !matches[0].notionId) record = matches[0];
      }
      const item = record ? await tx.acervo.update({where:{id:record.id},data}) :
        await tx.acervo.create({data:{...data,usuarioId:account.id}});
      await tx.acervoMidia.deleteMany({where:{acervoId:item.id,notionManaged:true}});
      if (images.length) await tx.acervoMidia.createMany({data:images.map((url,index)=>({
        acervoId:item.id, url, tipo:'imagem', ordem:index-images.length, notionManaged:true,
      }))});
    }
    await tx.acervo.updateMany({where:{notionId:{not:null,notIn:live},ativo:true},data:{ativo:false}});
  }, {timeout:120000,isolationLevel:'Serializable'});
  console.log(pages.length + ' fichas publicáveis, ' + changes.length + ' atualizadas.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const watch = process.argv.includes('--watch');
  const db = new PrismaClient();
  try {
    do {
      try { await sync(db); }
      catch (error) { console.error(error.message); if (!watch) { process.exitCode=1; break; } }
      if (watch) await wait(3600000);
    } while (watch);
  } finally { await db.$disconnect(); }
}
