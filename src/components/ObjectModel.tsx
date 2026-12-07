'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { T } from './Language';

const ThreeScene = dynamic(() => import('./ThreeScene'), { ssr: false });

export default function ObjectModel({ url, legenda = 'Ver em 3D' }: { url?: string | null; legenda?: string }) {
  const [open, setOpen] = useState(false);
  if (!url || !/^(https:\/\/|\/(?:api\/images|modelos-3d)\/)/i.test(url)) return null;
  const glb = /\.glb(?:$|[?#])/i.test(url);
  const sketchfab = /^https:\/\/sketchfab\.com\/(?:models\/|3d-models\/[^/]*?)([a-f0-9]{32})(?:\/embed)?\/?(?:[?#].*)?$/i.exec(url);
  const style = 'inline-block bg-primary px-4 py-2 rounded text-white';
  if (!glb && !sketchfab) return <a className={style} href={url} target="_blank" rel="noopener noreferrer"><T text="Ver em 3D" /></a>;
  return <div>
    <button className={style} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
      <T text={open ? 'Fechar modelo 3D' : legenda} />
    </button>
    {open && (glb ? <ThreeScene url={url} /> :
      <iframe className="w-full h-80 rounded mt-3" src={`https://sketchfab.com/models/${sketchfab![1]}/embed`} title="Modelo 3D" allowFullScreen />)}
  </div>;
}
