import { T } from './Language';
import videos from '@/lib/videos-notion.json';

const pecas: Record<string, string[]> = {
  'Máquina Remington': ['Máquina de Escrever Remington'],
  'Projetor Alemão': ['Projetor de cinema'],
  'Vídeo Telegrafo': ['Chave Telegráfica', 'Telégrafo'],
  'Tronco Palmeira': ['Tronco de Palmeira'],
};

export default function VideosNotion({ nomePeca }: { nomePeca?: string }) {
  const normalizar = (nome: string) => nome.trim().toLocaleLowerCase('pt-BR');
  const lista = videos.filter(video => nomePeca === undefined
    ? video.tipo !== 'banner'
    : pecas[video.titulo]?.some(nome => normalizar(nome) === normalizar(nomePeca)));
  lista.sort((a, b) => Number(b.tipo === 'intro') - Number(a.tipo === 'intro'));
  if (!lista.length) return null;
  return <div className={nomePeca ? 'space-y-4' : 'grid gap-6 sm:grid-cols-2'}>
    {lista.map(video => <article key={video.src}>
      <h3 className="font-semibold mb-2"><T text={video.titulo} /></h3>
      <video controls playsInline preload="none" poster={video.poster} src={video.src}
        aria-label={video.titulo} className="aspect-video w-full rounded-lg bg-black object-contain" />
      <p className="mt-1 text-sm">{video.duracao}</p>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer"><T text="Descrição e créditos" /></summary>
        <p className="mt-2">{video.descricao}</p>
        <p className="mt-2">{video.creditos}</p>
        {video.adicionais && <p>{video.adicionais}</p>}
      </details>
    </article>)}
  </div>;
}
