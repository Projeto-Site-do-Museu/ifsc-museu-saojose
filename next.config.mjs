/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      { source: '/modelos-3d/machado.glb', destination: 'https://raw.githubusercontent.com/Projeto-Site-do-Museu/museu-3D/bfe457e09abd6db7f43be4210d5399a4f59ddae2/sprint6/machado/machadoV1_LoRes.glb' },
      { source: '/modelos-3d/zoolito.glb', destination: 'https://raw.githubusercontent.com/Projeto-Site-do-Museu/museu-3D/bfe457e09abd6db7f43be4210d5399a4f59ddae2/sprint6/zoolito/zoolitoV2_LowPoly.glb' },
      { source: '/assets/Tela%20final-CkNX89Qb.png', destination: '/jogos/jogoPesca/assets/Tela%20final-CkNX89Qb.png' },
      { source: '/assets/animations/:path*', destination: '/jogos/jogoPesca/assets/animations/:path*' },
      { source: '/assets/bait.webp', destination: '/jogos/jogoPesca/assets/bait.webp' },
      { source: '/assets/cenario/:path*', destination: '/jogos/jogoPesca/assets/cenario/:path*' },
      { source: '/assets/fishing-rod-hook-icon-fish-hook-fish-catch-fishing-tip-victim-bait-trap-free-vector-2287970379.jpg', destination: '/jogos/jogoPesca/assets/fishing-rod-hook-icon-fish-hook-fish-catch-fishing-tip-victim-bait-trap-free-vector-2287970379.jpg' },
      { source: '/assets/index-C8GI-dcq.js', destination: '/jogos/jogoPesca/assets/index-C8GI-dcq.js' },
      { source: '/assets/index-CDHm_W7V.js', destination: '/jogos/jogoPesca/assets/index-CDHm_W7V.js' },
      { source: '/assets/index-jSV-uAfp.css', destination: '/jogos/jogoPesca/assets/index-jSV-uAfp.css' },
      { source: '/assets/peixes%2016/:path*', destination: '/jogos/jogoPesca/assets/peixes%2016/:path*' },
      { source: '/assets/peixes%2032/:path*', destination: '/jogos/jogoPesca/assets/peixes%2032/:path*' },
      { source: '/assets/peixes%2064/:path*', destination: '/jogos/jogoPesca/assets/peixes%2064/:path*' },
      { source: '/assets/peixes%208/:path*', destination: '/jogos/jogoPesca/assets/peixes%208/:path*' },
      { source: '/assets/sounds/:path*', destination: '/jogos/jogoPesca/assets/sounds/:path*' },
      { source: '/assets/tela%20como%20jogar/:path*', destination: '/jogos/jogoPesca/assets/tela%20como%20jogar/:path*' },
      { source: '/assets/tela%20final/:path*', destination: '/jogos/jogoPesca/assets/tela%20final/:path*' },
      { source: '/assets/tela%20inicial/:path*', destination: '/jogos/jogoPesca/assets/tela%20inicial/:path*' },
      { source: '/assets/tesouros%2016/:path*', destination: '/jogos/jogoPesca/assets/tesouros%2016/:path*' },
      { source: '/assets/tesouros%2032/:path*', destination: '/jogos/jogoPesca/assets/tesouros%2032/:path*' },
      { source: '/assets/tesouros%2064/:path*', destination: '/jogos/jogoPesca/assets/tesouros%2064/:path*' },
      { source: '/assets/ui/:path*', destination: '/jogos/jogoPesca/assets/ui/:path*' },
      { source: '/assets/whale.png', destination: '/jogos/jogoPesca/assets/whale.png' },
      { source: '/assets/artefatos/:path*', destination: '/jogos/jogoIsac/assets/artefatos/:path*' },
      { source: '/assets/controles.jpg', destination: '/jogos/jogoIsac/assets/controles.jpg' },
      { source: '/assets/controles.png', destination: '/jogos/jogoIsac/assets/controles.png' },
      { source: '/assets/historia.png', destination: '/jogos/jogoIsac/assets/historia.png' },
      { source: '/assets/index-BbrU_5f8.js', destination: '/jogos/jogoIsac/assets/index-BbrU_5f8.js' },
      { source: '/assets/index-CXEvgy8_.js', destination: '/jogos/jogoIsac/assets/index-CXEvgy8_.js' },
      { source: '/assets/logo.jpg', destination: '/jogos/jogoIsac/assets/logo.jpg' },
      { source: '/assets/personagens/:path*', destination: '/jogos/jogoIsac/assets/personagens/:path*' },
      { source: '/assets/phaser-UvlxNa5i.js', destination: '/jogos/jogoIsac/assets/phaser-UvlxNa5i.js' },
      { source: '/assets/salas/:path*', destination: '/jogos/jogoIsac/assets/salas/:path*' },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: 'extensaoads.sj.ifsc.edu.br',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  },
};

export default nextConfig;
