import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { uploadRoot } from '@/lib/fileUtils';

export async function GET(request: Request, { params }: {params: Promise<{filename: string}>}) {
  const { filename } = await params;
  if (!/^[a-f0-9-]{36}\.(mp4|webm)$/i.test(filename)) return new Response(null, { status: 404 });
  const file = path.join(uploadRoot(), 'videos', filename);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile() || !info.size) return new Response(null, { status: 404 });
  const size = info.size;
  let start = 0;
  let end = size - 1;
  const range = request.headers.get('range');
  const headers = new Headers({
    'Accept-Ranges':'bytes', 'Content-Type':filename.endsWith('.webm') ? 'video/webm' : 'video/mp4',
    'Cache-Control':'public, max-age=31536000, immutable',
  });
  if (range) {
    const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!parts || (!parts[1] && !parts[2])) return new Response(null, {status:416,headers:{'Content-Range':'bytes */'+size}});
    start = parts[1] ? Number(parts[1]) : Math.max(0, size - Number(parts[2]));
    if (parts[1] && parts[2]) end = Math.min(end, Number(parts[2]));
    if (start > end) return new Response(null, {status:416,headers:{'Content-Range':'bytes */'+size}});
    headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);
  }
  headers.set('Content-Length', String(end-start+1));
  const body = Readable.toWeb(createReadStream(file,{start,end})) as ReadableStream<Uint8Array>;
  return new Response(body,{status:range ? 206 : 200, headers});
}
