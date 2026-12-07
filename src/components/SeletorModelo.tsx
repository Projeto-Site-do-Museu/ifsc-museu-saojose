'use client';

import { useState } from 'react';
import ObjectModel from './ObjectModel';
import { T } from './Language';

export default function SeletorModelo({ modelos }: { modelos: {nome: string; url: string}[] }) {
  const [url, selecionar] = useState('');
  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-6 text-4xl"><T text="Acervo 3D" /></h1>
      <label className="mb-3 flex flex-wrap items-center gap-3">
        <T text="Escolha uma peça" />
        <select className="max-w-full rounded border bg-white px-3 py-2" value={url} onChange={e => selecionar(e.target.value)}>
          <option value="">Selecione</option>
          {modelos.map(modelo => <option key={modelo.nome + modelo.url} value={modelo.url}>{modelo.nome}</option>)}
        </select>
      </label>
      {url && <><ObjectModel key={url} url={url} /><p className="mt-3"><T text="Arraste para girar. Para aproximar, use a roda do mouse ou dois dedos na tela." /></p></>}
    </main>
  );
}
