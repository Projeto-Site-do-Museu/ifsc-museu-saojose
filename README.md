# Museu Histórico de São José — entrega 2026.2

## Rodar o site completo

Use a branch `entrega-museu-2026-2` do repositório `Projeto-Site-do-Museu/ifsc-museu-saojose` ou extraia o ZIP completo em uma pasta. O pacote contém o catálogo importado do Notion, as imagens, os modelos GLB e os vídeos. Você precisa do Docker com contêineres Linux e do Docker Compose v2 com suporte a `--wait`. A primeira montagem pelo código precisa de internet para baixar as dependências e os dois modelos históricos externos. As execuções seguintes reutilizam imagens e volumes locais.

~~~sh
git clone --depth 1 --single-branch --branch entrega-museu-2026-2 https://github.com/Projeto-Site-do-Museu/ifsc-museu-saojose.git
cd ifsc-museu-saojose
~~~

Abra o terminal na pasta que contém este README. No **Windows**, inicie o Docker Desktop e execute:

~~~powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\Iniciar-Museu.ps1
~~~

Na **VM Linux** ou no macOS, execute:

~~~sh
sh Iniciar-Museu.sh
~~~

Abra **http://localhost:3100**. A inicialização cria credenciais locais em `.env.entrega`, prepara as tabelas do MySQL, instala o material de `acervo/` e espera a aplicação responder. As portas 3000 e 3306 podem permanecer fechadas. A porta 3100 deve estar livre. O banco e os uploads usam volumes persistentes. Para repetir um teste na mesma máquina, use o mesmo diretório e mantenha o arquivo de credenciais. No servidor da escola, para verificar antes da publicação, acesse pela própria VM ou por um túnel SSH (`ssh -L 3100:127.0.0.1:3100 usuario@servidor`). A publicação por domínio e HTTPS é uma etapa própria da administração da VM.

## Conferir a entrega

- Em `/acervo/completo`, confira as 216 fichas sem filtro, pesquise Remington e reproduza o vídeo da ficha.
- Em `/exposicoes`, escolha uma peça, abra o modelo e arraste para girar.
- Em `/about#videos`, reproduza Gilberto Gerlach. A exportação inclui 12 vídeos de galeria e um banner.
- Em `/api/health`, o retorno esperado é `{"status":"ok"}`.
- Para examinar a inicialização: `docker compose --env-file .env.entrega -f compose.entrega.yml logs preparar app`. No modo de apresentação privada, acrescente `-f compose.estado.yml` antes de `logs`.

## Levar a versão em execução para a apresentação

No PC que já roda a versão aprovada do museu na porta 3100, abra o PowerShell **na pasta Museu-Final**, com o Docker ligado e sem editar o acervo durante a exportação. Execute uma única vez:

~~~powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\Exportar-Imagens.ps1 -ComEstadoLocal
~~~

Isso gera `imagens-docker.tar` com as imagens em execução e a pasta privada `estado-local` com o banco e os uploads. No PC do professor, **extraia primeiro o pacote completo** e ponha o TAR e essa pasta ao lado de `Iniciar-Museu.ps1`. Execute o mesmo comando de inicialização do Windows. A importação usa um projeto Docker próprio, precisa de volumes novos na primeira restauração e preserva os dados nas próximas aberturas. A instalação pelo TAR requer a mesma arquitetura de CPU da máquina de origem. Recursos externos, como o mapa, dependem de internet.

Para o grupo e para revisão use o pacote de código e catálogo ou o clone. O snapshot privado contém registros internos e deve ficar fora do Git e de links públicos. Para levar só as imagens prontas, execute o exportador sem o parâmetro `-ComEstadoLocal`. Reserve espaço para o TAR, a extração e os volumes. No PC de origem, continue usando o projeto `museu-ensaio-csv` que já atende na porta 3100.

## Documentação complementar

## Visão Geral
Este projeto é uma landing page responsiva para o Museu Histórico de São José, desenvolvida com **Next.js** e **Tailwind CSS**. O objetivo é proporcionar uma experiência imersiva para os visitantes, incluindo um **tour 3D interativo**.

## Tecnologias Utilizadas
- **Next.js** (React Framework)
- **Tailwind CSS** (Estilização)
- **TypeScript** (Tipagem)
- **Three.js** (para o tour 3D)
- **Docker** (Containerização)

## Rodar com Docker

Na pasta que contém o Dockerfile, copie o arquivo de configuração.

~~~powershell
Copy-Item .env.example .env
~~~

No arquivo local, defina a mesma senha em MY_SECRET_PW e na URL do MySQL, gere um JWT_SECRET aleatório com pelo menos 32 caracteres e ajuste APP_ORIGIN para http://localhost:3000. Mantenha o host mysql em DATABASE_URL. No PowerShell, o comando abaixo gera uma sequência aleatória para usar como segredo.

~~~powershell
[guid]::NewGuid().ToString('N')
~~~

Com o Docker em funcionamento, execute uma linha por vez na primeira instalação.

~~~sh
docker compose build app
docker compose up -d mysql
docker compose run --rm app npx prisma migrate deploy
docker compose up -d app
docker compose ps
~~~

Abra http://localhost:3000. Para a aula, um banco vazio pode receber o catálogo local com o comando abaixo. A carga usa as fichas e fotografias presentes na entrega e só roda em banco sem peças. Em produção, use a sincronização da base do museu.

~~~sh
docker compose run --rm app node scripts/demo-acervo.mjs
~~~

Use docker compose down para encerrar e docker compose up -d para iniciar novamente no mesmo PC. O MySQL e os anexos usam volumes persistentes. Para levar cadastros existentes para outro servidor, transporte também o backup do banco e dos uploads.

## Importar uma exportação CSV do Notion

O ZIP original e o pacote preparado ficam fora desta pasta. O site usa MySQL e o volume de uploads para servir o catálogo. As fotografias ganham miniaturas e cópias WebP com no máximo 1600 px. Os modelos GLB são servidos quando o visitante abre o visualizador.

Na pasta do projeto, o pacote fornecido para o ensaio pode ser aberto em um segundo ambiente Docker. Inicie primeiro o site original. O comando abaixo requer Python 3, Docker Desktop e a configuração local do projeto.

~~~powershell
python scripts/ensaiar-exportacao.py ../teste-acervo/pacote
~~~

Na primeira execução o script copia banco e uploads do site em uso para volumes próprios. Em seguida, aplica as migrações e roda a mesma importação duas vezes na cópia. O ensaio fica em http://localhost:3100/acervo/completo e o acervo 3D em http://localhost:3100/exposicoes. Para encerrar esse ambiente, execute:

~~~powershell
docker compose -f docker-compose.yml -f compose.ensaio.yml -p museu-ensaio-csv down
~~~

Para preparar outra exportação, use Python 3 com Pillow e o executável heif-convert (libheif) disponível no PATH. Use um diretório separado por exportação. O arquivo catalogo.json só é substituído depois de todas as conversões concluírem.

~~~powershell
python scripts/preparar-exportacao.py caminho/para/exportacao.zip ../teste-acervo/novo-pacote
python scripts/ensaiar-exportacao.py ../teste-acervo/novo-pacote
~~~

O importador identifica cada registro pela URL de origem. Bloqueia URLs duplicadas, registros importados ausentes e correspondências ambíguas com o catálogo local. A coluna Add controla a publicação. Uma célula vazia de foto ou modelo preserva a mídia anterior. A opção --substituir-demo arquiva somente as fichas da carga de demonstração. O importador antigo import-acervo.ts limpa as tabelas e não faz parte deste fluxo.

## Acervo do Notion

O responsável pelo espaço cria uma integração interna de leitura, concede acesso à base **Metadados - acervo (2026.2)** e configura NOTION_TOKEN no ambiente de hospedagem. O identificador da tabela está no arquivo de exemplo. A equipe deve confirmar se a marca **Add** identifica peças autorizadas para publicação. A integração lê somente fichas marcadas.

Com as migrações aplicadas, teste a primeira sincronização e só depois ative a execução a cada hora.

~~~sh
docker compose --profile notion run --rm notion node scripts/sync-notion.mjs
docker compose --profile notion up -d notion
docker compose logs --tail=20 notion
~~~

Confira uma ficha em /acervo/completo, a coleção, a capa e o modelo, quando disponível. Uma alteração de título deve atualizar a mesma peça. Desmarcar Add retira a ficha sincronizada da exibição após a próxima leitura completa. Uma falha mantém a última versão publicada. O cadastro local só é associado automaticamente na primeira leitura quando o número de inventário identifica um único registro. Revise correspondências sem número antes de combinar catálogos.

**Mídia.** Arquivos de imagem anexados no Notion são copiados para o volume de uploads. Uma fotografia já presente em public/imagens/acervo é reutilizada quando os bytes coincidem. Links do Drive ficam na ficha para consulta. Uma pasta compartilhada exige a identificação da capa pela equipe. O campo Modelo 3D aceita GLB ou um link HTTPS para o visualizador. A ficha abre o modelo mediante clique.

**Administração.** O painel continua em /admin para convites, contas, traduções e edição do conteúdo local. Fichas sincronizadas devem ser atualizadas pelo Notion.


## Manutenção

O esquema do banco está em prisma/schema.prisma e as migrações em prisma/migrations. As tabelas históricas de artigos e contagem de visitas foram preservadas. O procedimento de produção, backup e administração está em [DEPLOYMENT.md](DEPLOYMENT.md).

## Atualizar os vídeos do Notion

A versão entregue já inclui os vídeos preparados. O Docker não precisa do ZIP original, do Python nem do FFmpeg para exibi-los. Para atualizar a partir de outra exportação com a mesma tabela, use Python 3.11 ou superior com Pillow instalado e FFmpeg no PATH:

~~~powershell
python scripts/preparar-videos.py "C:\caminho\videos.zip"
~~~

O script lê as linhas com Add marcado, reaproveita os MP4 idênticos da pasta pública e prepara os novos vídeos e suas capas. O catálogo gerado em `src/lib/videos-notion.json` acompanha a próxima compilação do site. Os vínculos com as fichas estão em `src/components/VideosNotion.tsx`.
