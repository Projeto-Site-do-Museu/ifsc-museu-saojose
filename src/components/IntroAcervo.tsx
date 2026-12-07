import { T } from '@/components/Language';
import React from 'react';

export default function IntroAcervo() {
  return (
    <section
      className="w-full flex justify-center items-center py-16 px-4"
      style={{ backgroundColor: '#F2F2F2' }}
    >
      <div className="w-full max-w-none bg-white/90 rounded-3xl shadow-2xl p-6 md:p-12 flex flex-col md:flex-row items-center md:items-stretch gap-8 md:gap-12 transition-all duration-300">
        {/* Objeto 3D à esquerda no desktop, em cima no mobile */}
        <div className="w-full md:w-1/2 flex justify-center items-center">
          <img loading="lazy" src="/imgs/museu.jpg" alt="Museu Histórico de São José" className="w-full h-64 md:h-[400px] object-cover rounded-xl border shadow-lg" />
        </div>
        {/* Texto à direita no desktop, embaixo no mobile */}
        <div className="w-full md:w-1/2 flex flex-col justify-center items-center md:items-start text-center md:text-left space-y-6">
          <h2 className="text-3xl md:text-4xl font-bold text-primary font-worksans drop-shadow mb-2">
            <T text={'Explore o Acervo 3D do Museu'} />{' '}
          </h2>
          <p className="text-lg md:text-xl text-primary font-worksans">
            <T
              text={
                'Descubra uma nova forma de interagir com a história! Nossa página de Acervos reúne'
              }
            />{' '}
            <span className="font-semibold text-primary">
              <T text={'objetos 3D interativos'} />{' '}
            </span>
            <T
              text={
                ', informações detalhadas sobre artefatos históricos e curiosidades do patrimônio de São José.'
              }
            />{' '}
          </p>
          <ul className="text-base md:text-lg text-primary font-worksans list-disc list-inside space-y-1">
            <li>
              <T
                text={
                  'Visualize modelos 3D de peças do museu em qualquer dispositivo'
                }
              />{' '}
            </li>
            <li>
              <T
                text={'Leia sobre a origem, uso e importância de cada artefato'}
              />
            </li>
            <li>
              <T text={'Descubra curiosidades e fatos históricos exclusivos'} />
            </li>
            <li>
              <T
                text={'Experimente a tecnologia e mergulhe na cultura local'}
              />
            </li>
          </ul>
          <a
            href="/exposicoes"
            className="mt-4 inline-flex w-full justify-center rounded-xl bg-primary px-8 py-4 text-lg font-bold text-white shadow-md transition-all duration-300 hover:bg-accent sm:w-auto"
          >
            <T text={'Acesse nosso acervo 3D'} />
          </a>
        </div>
      </div>
    </section>
  );
}
