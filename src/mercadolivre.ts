import { localDay } from './time.ts';
import type { Config, PostRecord, State } from './types.ts';
import type { TelegramClient } from './telegram.ts';
import { escapeHtml } from './copy.ts';

const LIST_PRODUCT_ID = 'mercadolivre:list';

export async function postMercadoLivreList(
  state: State,
  config: Config,
  tg: TelegramClient,
  listUrl: string,
  now: Date,
): Promise<boolean> {
  const today = localDay(now, config.fusoHorario);
  const alreadyPosted = state.posts.some(
    (p) =>
      p.ok &&
      p.marketplace === 'mercado_livre' &&
      p.productId === LIST_PRODUCT_ID &&
      localDay(new Date(p.at), config.fusoHorario) === today,
  );
  if (alreadyPosted || !state.telegram.channelId) return false;

  const caption = [
    `🛍️ <b>${escapeHtml(config.marca)} — Mercado Livre</b>`,
    '',
    'Ofertas selecionadas com avaliações e descontos conferidos no Mercado Livre.',
    '',
    'A lista pública é atualizada pelo portal oficial de afiliados.',
    '',
    '#publi',
  ].join('\\n');

  await tg.sendText(state.telegram.channelId, caption, listUrl, 'Ver ofertas no Mercado Livre');

  const record: PostRecord = {
    id: `ml-list-${now.getTime().toString(36)}`,
    at: now.toISOString(),
    channel: 'telegram',
    marketplace: 'mercado_livre',
    productId: LIST_PRODUCT_ID,
    name: 'Lista Achados do Kel — Mercado Livre',
    price: null,
    link: listUrl,
    niche: 'mercado_livre',
    index: null,
    ok: true,
  };
  state.posts.push(record);
  return true;
}
