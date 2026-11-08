// Gera os ícones PNG do painel a partir do SVG.
import sharp from 'sharp';
const src = 'site/icons/icon.svg';
for (const size of [180, 192, 512]) {
  await sharp(src).resize(size, size).png().toFile(`site/icons/icon-${size}.png`);
}
// versão "maskable": ícone com margem de segurança sobre fundo azul
const inner = await sharp(src).resize(360, 360).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#2563EB' } })
  .composite([{ input: inner, top: 76, left: 76 }])
  .png()
  .toFile('site/icons/icon-maskable-512.png');
console.log('ícones gerados');
