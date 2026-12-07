'use client';

import { T } from '@/components/Language';
import { useAdmin } from '@/contexts/AdminContext';
import {
  Edit,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import VideosNotion from './VideosNotion';
import ObjectModel from './ObjectModel';
import { indexarFicha, filtrarFichas } from '@/lib/filtro-acervo';
const ItemEditor = dynamic(() => import('./ItemEditor'));

interface Item {
  id: number;
  img: string | null;
  text: string;
  descricao?: string;
  colecao?: string | null;
}

interface AcervoItem {
  id: number;
  titulo: string;
  nome?: string;
  numeroInventario?: string;

  descricao?: string;
  conteudo?: string;
  contextoHistorico?: string;

  artista?: string;
  colecao?: string;
  tags?: string;
  localizacao?: string;
  periodo?: string;

  dataProducao?: string;
  material?: string;
  tecnica?: string;

  altura?: string;
  largura?: string;
  profundidade?: string;

  cidadeOrigem?: string;
  estadoOrigem?: string;
  paisOrigem?: string;

  doador?: string;
  formaAquisicao?: string;
  estadoConservacao?: string;

  imagem?: string;
  imagemCapa?: string;
  modelo3d?: string;
  responsavel?: string;
  dimensoesTexto?: string;
  origemTexto?: string;
  fotosAdicionais?: string;
  midias?: Media[];

  textosDrive?: string;
  linkDrive?: string;
  outrasFontes?: string;

  ordem?: number;
  ativo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface Media {
  id?: number;
  tipo: 'imagem' | 'iframe' | 'modelo3d';
  url: string;
  titulo?: string;
  ordem?: number;
}

export default function GallerySection() {
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState('');
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [editingItem, setEditingItem] = useState<AcervoItem | null>(null);
  const [viewingItem, setViewingItem] = useState<AcervoItem | null>(null);
  const [showCarousel, setShowCarousel] = useState(false);
  const { isAdmin, token } = useAdmin();

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const response = await fetch('/api/gallery');
        if (!response.ok) throw new Error('Falha ao buscar itens do acervo');
        setItems(await response.json());
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
      } finally {
        setLoading(false);
      }
    };

    fetchItems();
  }, []);

  const handleAddItem = () => {
    setEditingItem(null);
    setShowEditor(true);
  };

  const handleEditItem = async (item: Item) => {
    try {
      const [itemResponse, mediasResponse] = await Promise.all([
        fetch(`/api/acervo/${item.id}`),
        fetch(`/api/acervo/${item.id}/midias`),
      ]);

      if (itemResponse.ok) {
        const itemCompleto = await itemResponse.json();
        let midias: Media[] = [];

        if (mediasResponse.ok) {
          midias = await mediasResponse.json();
        }

        setEditingItem({ ...itemCompleto, midias });
        setShowEditor(true);
      }
    } catch (error) {
      console.error('Erro ao buscar item para edição:', error);
    }
  };

  const handleViewItem = async (item: Item) => {
    try {
      const [itemResponse, mediasResponse] = await Promise.all([
        fetch(`/api/acervo/${item.id}`),
        fetch(`/api/acervo/${item.id}/midias`),
      ]);

      if (itemResponse.ok) {
        const itemCompleto = await itemResponse.json();
        let midias: Media[] = [];

        if (mediasResponse.ok) {
          midias = await mediasResponse.json();
        }

        setViewingItem({ ...itemCompleto, imagem: itemCompleto.imagem || item.img, midias });
        setShowCarousel(true);
      }
    } catch (error) {
      console.error('Erro ao buscar item:', error);
    }
  };

  useEffect(() => {
    if (!showCarousel) {
      // Remove modal styles when closed
      document.documentElement.classList.remove('modal-open');
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      return;
    }

    // Add modal styles when opened
    document.documentElement.classList.add('modal-open');
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowCarousel(false);
        setViewingItem(null);
      }
    };

    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.documentElement.classList.remove('modal-open');
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [showCarousel]);

  const handleDeleteItem = async (item: Item) => {
    if (!token) return;

    const confirmDelete = window.confirm(
      `Tem certeza que deseja deletar "${item.text}"?`,
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`/api/acervo/${item.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setItems(items.filter((i) => i.id !== item.id));
      } else {
        const errorData = await response.json();
        alert(`Erro ao deletar: ${errorData.error}`);
      }
    } catch (error) {
      console.error('Erro ao deletar item:', error);
      alert('Erro ao deletar item');
    }
  };

  const handleSaveItem = (savedItem: AcervoItem) => {
    // Recarregar a galeria após salvar
    window.location.reload();
  };

  const fichas = useMemo(() => items.map(indexarFicha), [items]);
  const opcoes = useMemo(() => {
    const nomes = new Map<string, string>();
    for (const ficha of fichas) {
      for (const [chave, nome] of ficha.filtros) nomes.set(chave, nome);
    }
    return Array.from(nomes).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
  }, [fichas]);
  const filtered = filtrarFichas(fichas, selecionados, search);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-xl text-gray-600">
          <T text={'Carregando galeria...'} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-xl text-red-600">
          <T text={'Erro:'} /> {error}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <fieldset>
          <legend className="mb-2 font-semibold text-gray-950"><T text="Coleções e categorias" /></legend>
          <div className="flex flex-wrap gap-2">
            {opcoes.map(([chave, nome]) => {
              const ativo = selecionados.includes(chave);
              return (
                <button type="button" key={chave} aria-pressed={ativo}
                  className={`rounded border px-3 py-2 text-sm ${ativo ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}
                  onClick={() => setSelecionados(atuais => atuais.includes(chave)
                    ? atuais.filter(valor => valor !== chave) : [...atuais, chave])}>
                  {nome}
                </button>
              );
            })}
          </div>
        </fieldset>
        <label className="block mt-4 text-gray-950" htmlFor="busca-acervo"><T text="Buscar no acervo" /></label>
        <input id="busca-acervo" type="search" value={search} onChange={event => setSearch(event.target.value)}
          className="w-full px-4 py-3 border rounded text-gray-950 bg-white" />
        <div className="mt-2 flex items-center gap-4 text-gray-800">
          <span role="status"><T text="Resultados" />: {filtered.length}</span>
          {(search || selecionados.length > 0) && (
            <button type="button" className="underline" onClick={() => { setSearch(''); setSelecionados([]); }}>
              <T text="Limpar filtros" />
            </button>
          )}
        </div>
      </div>
      <div className="flex justify-between items-center mb-12">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            <T text={'Galeria do Acervo'} />{' '}
          </h1>
          <p className="text-gray-600">
            <T
              text={'Explore os itens do acervo do Museu Histórico de São José'}
            />{' '}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={handleAddItem}
            className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded"
          >
            <Plus size={20} />
            <T text={'Adicionar Item'} />{' '}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
        {items.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-16">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                <ImageIcon size={24} className="text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                <T text={'Nenhum item no acervo'} />{' '}
              </h3>
              <p className="text-gray-600 mb-4">
                <T
                  text={'Adicione itens para começar a construir sua galeria'}
                />{' '}
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="inline-flex items-center gap-2 bg-primary text-white px-4 py-2 rounded hover:bg-primary/90 transition-colors"
                >
                  <Plus size={16} />
                  <T text={'Adicionar Primeiro Item'} />{' '}
                </button>
              )}
            </div>
          </div>
        ) : (
          filtered.length === 0 ? <p className="col-span-full text-center text-gray-600"><T text="Nenhuma peça encontrada." /></p> :
          filtered            .map((item) => {
              return (
                <div
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (
                      e.target === e.currentTarget &&
                      (e.key === 'Enter' || e.key === ' ')
                    ) {
                      e.preventDefault();
                      handleViewItem(item);
                    }
                  }}
                  key={item.id}
                  className="group relative bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 text-left w-full"
                  onClick={() => handleViewItem(item)}
                >
                  {/* Área da imagem com fundo preto */}
                  <div className="relative w-full aspect-square bg-black flex items-center justify-center p-4">
                    {item.img ? <Image
                      src={item.img}
                      unoptimized={item.img.startsWith('/api/images/') && item.img.endsWith('.webp')}
                      alt={item.text}
                      width={300}
                      height={300}
                      className="max-w-full max-h-full object-contain transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
                    /> : <span className="text-sm text-white"><T text="Fotografia indisponível" /></span>}

                    {/* Controles admin */}
                    {isAdmin && (
                      <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditItem(item);
                          }}
                          className="text-foreground p-2 rounded-full shadow-lg bg-primary"
                          title="Editar"
                        >
                          <Edit size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteItem(item);
                          }}
                          className="text-foreground p-2 rounded-full shadow-lg bg-primary"
                          title="Deletar"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Área de informações */}
                  <div className="bg-white p-4 space-y-2">
                    <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 mb-3">
                      <T text={item.text} />
                    </h3>
                    {item.colecao && (
                      <div className="text-xs text-gray-500 mb-2">
                        <T text={'Coleção:'} /> {item.colecao}
                      </div>
                    )}
                    <div className="text-xs text-gray-600 space-y-1">
                      {item.descricao && (
                        <p className="text-gray-600 text-xs mt-2 line-clamp-2">
                          <T text={item.descricao} />
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
        )}
      </div>

      {showEditor && (
        <ItemEditor
          item={editingItem || { id: 0, titulo: '' }}
          onClose={() => {
            setShowEditor(false);
            setEditingItem(null);
          }}
          onSave={handleSaveItem}
        />
      )}

      {viewingItem &&
        showCarousel &&
        (() => {
          const imageMedias = (viewingItem.midias || []).filter(
            (m) => m.tipo === 'imagem',
          );
          const mainImageUrl =
            imageMedias[0]?.url ||
            viewingItem.imagemCapa ||
            viewingItem.imagem ||
            '';
          const modelos = Array.from(new Set([
            viewingItem.modelo3d,
            ...(viewingItem.midias || []).filter(m => m.tipo === 'modelo3d' ||
              (m.tipo === 'iframe' && /sketchfab\.com|\.glb(?:$|[?#])/i.test(m.url))).map(m => m.url),
          ].filter((url): url is string => Boolean(url))));
          const otherImages = imageMedias.slice(1);

          return (
            <div
              role="dialog"
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 w-screen h-screen pointer-events-auto"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setShowCarousel(false);
                  setViewingItem(null);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setShowCarousel(false);
                  setViewingItem(null);
                }
              }}
              tabIndex={-1}
            >
              <div
                role="document"
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-lg max-w-4xl w-full mx-4 overflow-y-auto max-h-[90vh] shadow-2xl flex flex-col"
              >
                {/* Header com Título - Sticky */}
                <div className="sticky top-0 bg-white border-b border-gray-200 p-6 z-10">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-3xl font-bold text-gray-800">
                        <T text={viewingItem.titulo} />
                      </h2>
                      {viewingItem.nome &&
                        viewingItem.nome !== viewingItem.titulo && (
                          <p className="text-gray-600 mt-1">
                            <T text={viewingItem.nome} />
                          </p>
                        )}
                      {viewingItem.numeroInventario && (
                        <p className="text-sm text-gray-500 mt-2">
                          <T text={'Nº Inventário:'} />{' '}
                          <strong>{viewingItem.numeroInventario}</strong>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCarousel(false);
                        setViewingItem(null);
                      }}
                      className="text-gray-400 hover:text-gray-600 text-xl"
                      title="Fechar (ESC)"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* Conteúdo Principal */}
                <div className="p-6 space-y-6">
                  {/* Imagem Principal */}
                  <VideosNotion nomePeca={viewingItem.titulo} />
                  {modelos.map((modelo, i) => (
                    <ObjectModel key={modelo} url={modelo} legenda={modelos.length > 1 ? `Ver modelo 3D ${i + 1}` : 'Ver em 3D'} />
                  ))}
                  {viewingItem.responsavel && <p><strong>Responsável: </strong>{viewingItem.responsavel}</p>}
                  {viewingItem.origemTexto && <p><strong>Origem: </strong>{viewingItem.origemTexto}</p>}
                  {viewingItem.dimensoesTexto && <p><strong>Dimensões: </strong>{viewingItem.dimensoesTexto}</p>}
                  {mainImageUrl && (
                    <div className="rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                      <Image
                        src={mainImageUrl}
                        alt={viewingItem.titulo}
                        width={800}
                        height={500}
                        className="w-full h-auto object-contain max-h-96"
                        sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
                      />
                    </div>
                  )}

                  {/* Informações Básicas */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                    {viewingItem.colecao && (
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">
                          <T text={'Coleção'} />
                        </p>
                        <p className="text-gray-800 font-medium">
                          {viewingItem.colecao}
                        </p>
                      </div>
                    )}
                    {viewingItem.periodo && (
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">
                          <T text={'Período'} />
                        </p>
                        <p className="text-gray-800 font-medium">
                          <T text={viewingItem.periodo} />
                        </p>
                      </div>
                    )}
                    {viewingItem.dataProducao && (
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">
                          <T text={'Data de Produção'} />
                        </p>
                        <p className="text-gray-800 font-medium">
                          {viewingItem.dataProducao}
                        </p>
                      </div>
                    )}
                    {viewingItem.artista && (
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">
                          <T text={'Artista'} />
                        </p>
                        <p className="text-gray-800 font-medium">
                          {viewingItem.artista}
                        </p>
                      </div>
                    )}
                    {viewingItem.localizacao && (
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">
                          <T text={'Localização'} />
                        </p>
                        <p className="text-gray-800 font-medium">
                          {viewingItem.localizacao}
                        </p>
                      </div>
                    )}
                    {viewingItem.doador && (
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">
                          <T text={'Doador'} />
                        </p>
                        <p className="text-gray-800 font-medium">
                          {viewingItem.doador}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Características Técnicas */}
                  {(viewingItem.material ||
                    viewingItem.tecnica ||
                    viewingItem.estadoConservacao ||
                    viewingItem.formaAquisicao) && (
                    <div className="border-l-4 border-blue-500 pl-4">
                      <h3 className="font-semibold text-gray-800 mb-3">
                        <T text={'Características'} />
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-800">
                        {viewingItem.material && (
                          <p>
                            <strong className="text-gray-900">
                              <T text={'Material:'} />
                            </strong>{' '}
                            <T text={viewingItem.material} />
                          </p>
                        )}
                        {viewingItem.tecnica && (
                          <p>
                            <strong className="text-gray-900">
                              <T text={'Técnica:'} />
                            </strong>{' '}
                            <T text={viewingItem.tecnica} />
                          </p>
                        )}
                        {viewingItem.estadoConservacao && (
                          <p>
                            <strong className="text-gray-900">
                              <T text={'Estado:'} />
                            </strong>{' '}
                            <T text={viewingItem.estadoConservacao} />
                          </p>
                        )}
                        {viewingItem.formaAquisicao && (
                          <p>
                            <strong className="text-gray-900">
                              <T text={'Aquisição:'} />
                            </strong>{' '}
                            {viewingItem.formaAquisicao}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Dimensões */}
                  {(viewingItem.altura ||
                    viewingItem.largura ||
                    viewingItem.profundidade) && (
                    <div className="border-l-4 border-green-500 pl-4">
                      <h3 className="font-semibold text-gray-800 mb-2">
                        <T text={'Dimensões'} />
                      </h3>
                      <div className="text-sm text-gray-700 space-y-1">
                        {viewingItem.altura && (
                          <p>
                            <T text={'Altura:'} />{' '}
                            <strong>{viewingItem.altura}</strong>
                          </p>
                        )}
                        {viewingItem.largura && (
                          <p>
                            <T text={'Largura:'} />{' '}
                            <strong>{viewingItem.largura}</strong>
                          </p>
                        )}
                        {viewingItem.profundidade && (
                          <p>
                            <T text={'Profundidade:'} />{' '}
                            <strong>{viewingItem.profundidade}</strong>
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Local de Origem */}
                  {(viewingItem.cidadeOrigem ||
                    viewingItem.estadoOrigem ||
                    viewingItem.paisOrigem) && (
                    <div className="border-l-4 border-purple-500 pl-4">
                      <h3 className="font-semibold text-gray-800 mb-2">
                        <T text={'Local de Origem'} />
                      </h3>
                      <p className="text-sm text-gray-700">
                        {[
                          viewingItem.cidadeOrigem,
                          viewingItem.estadoOrigem,
                          viewingItem.paisOrigem,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </div>
                  )}

                  {/* Descrição */}
                  {(viewingItem.descricao || viewingItem.conteudo) && (
                    <div className="border-l-4 border-yellow-500 pl-4">
                      <h3 className="font-semibold text-gray-800 mb-2">
                        <T text={'Descrição'} />
                      </h3>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                        {viewingItem.descricao || viewingItem.conteudo}
                      </p>
                    </div>
                  )}

                  {/* Contexto Histórico */}
                  {viewingItem.contextoHistorico && (
                    <div className="border-l-4 border-orange-500 pl-4 bg-orange-50 p-4 rounded">
                      <h3 className="font-semibold text-gray-800 mb-2">
                        <T text={'Contexto Histórico'} />
                      </h3>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                        <T text={viewingItem.contextoHistorico} />
                      </p>
                    </div>
                  )}

                  {/* Tags */}
                  {viewingItem.tags && (
                    <div>
                      <h3 className="font-semibold text-gray-800 mb-2 text-sm">
                        <T text={'Tags'} />
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {viewingItem.tags.split(',').map((tag: string) => (
                          <span
                            key={tag.trim()}
                            className="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full"
                          >
                            {tag.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Documentos */}
                  {(viewingItem.textosDrive ||
                    viewingItem.linkDrive ||
                    viewingItem.outrasFontes) && (
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h3 className="font-semibold text-gray-800 mb-2">
                        <T text={'Documentação'} />
                      </h3>
                      <div className="space-y-2 text-sm">
                        {viewingItem.textosDrive && (
                          <p className="text-gray-700">
                            <strong>
                              <T text={'Textos:'} />
                            </strong>{' '}
                            {viewingItem.textosDrive}
                          </p>
                        )}
                        {viewingItem.linkDrive && (
                          <p>
                            <a
                              href={viewingItem.linkDrive}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:underline font-medium"
                            >
                              <T text={'📁 Acessar Google Drive'} />{' '}
                            </a>
                          </p>
                        )}
                        {viewingItem.outrasFontes && (
                          <p className="text-gray-700">
                            <strong>
                              <T text={'Outras fontes:'} />
                            </strong>{' '}
                            {viewingItem.outrasFontes}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Outras Imagens */}
                  {otherImages.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-lg text-gray-800 mb-4">
                        <T text={'Galeria adicional ('} />
                        {otherImages.length})
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {otherImages.map((media) => (
                          <div
                            key={media.id || media.url}
                            className="overflow-hidden rounded-lg border-2 border-gray-200 hover:border-blue-400 transition-all"
                          >
                            <Image
                              src={media.url}
                              alt={media.titulo || 'Imagem adicional do item'}
                              width={200}
                              height={200}
                              className="w-full h-40 object-cover hover:scale-105 transition-transform"
                              sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer com Botão Fechar */}
                <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCarousel(false);
                      setViewingItem(null);
                    }}
                    className="px-6 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-medium transition-colors"
                  >
                    <T text={'Fechar'} />{' '}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}
