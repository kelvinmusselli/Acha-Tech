import type { FetchLike } from './shopee.ts';

export const brl = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v).replace(/ /g, ' ');

export const compact = (v: number) =>
  new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(v).replace(/ /g, ' ');

export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const HOOKS: Record<string, string[]> = {
  clima: ['Achado para os dias quentes', 'Conforto térmico com preço bom', 'Para refrescar a casa'],
  audio: ['Achado de áudio do dia', 'Som bom sem gastar muito', 'Para ouvir música e chamadas'],
  casa: ['Achado de casa inteligente', 'Para deixar a casa mais prática', 'Upgrade simples para a casa'],
  upgrade: ['Upgrade acessível do dia', 'Para turbinar o setup', 'Achado para PC e celular'],
};
const GENERIC = ['Achado do dia', 'Oferta selecionada', 'Vale a pena conferir'];

export function pickHook(niche: string, seed: number): string {
  const list = HOOKS[niche] ?? GENERIC;
  return list[Math.abs(seed) % list.length];
}

export interface CaptionInput {
  hook: string;
  name: string;
  price: number | null;
  discount?: number;
  rating?: number | null;
  sales?: number;
  marketplace: 'shopee' | 'mercadolivre';
  link: string;
}

/** Legenda do post (HTML do Telegram). Usa só dados reais vindos da API ou do link enviado. */
export function buildCaption(i: CaptionInput): string {
  const name = i.name.length > 140 ? i.name.slice(0, 137).trimEnd() + '…' : i.name;
  const lines = [`<b>${escapeHtml(i.hook)}</b>`, '', escapeHtml(name), ''];
  if (i.price !== null) {
    const off = i.discount && i.discount >= 5 ? `  (-${i.discount}%)` : '';
    lines.push(`💰 <b>${brl(i.price)}</b>${off}`);
  } else {
    lines.push('💰 Confira o preço atualizado no link');
  }
  const social: string[] = [];
  if (i.rating) social.push(`⭐ ${i.rating.toFixed(1).replace('.', ',')}`);
  if (i.sales && i.sales > 0) social.push(`${compact(i.sales)} vendidos`);
  if (social.length) lines.push(social.join(' · '));
  lines.push(`🛒 ${i.marketplace === 'shopee' ? 'Shopee' : 'Mercado Livre'}`, '', `👉 ${i.link}`, '', '#publi · link de afiliado');
  return lines.join('\n').slice(0, 1020);
}

/**
 * Chamada opcional à Claude API para uma frase de abertura. Se não houver chave, ou se a
 * resposta vier fora do padrão, usa a frase pronta do nicho.
 */
export async function aiHook(
  apiKey: string | null,
  productName: string,
  fallback: string,
  fetcher: FetchLike = fetch,
): Promise<string> {
  if (!apiKey) return fallback;
  try {
    const res = await fetcher('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: 'claude-haiku-5-5',
        max_tokens: 60,
        messages: [
          {
            role: 'user',
            content:
              'Escreva UMA frase curta (máximo 55 caracteres), em português do Brasil, para abrir um post de oferta deste produto. ' +
              'Não cite especificações, números, preços, avaliações nem promessas que não estejam no nome. Sem emojis, sem aspas, sem hashtags. ' +
              `Produto: ${productName}`,
          },
        ],
      }),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { content?: { type: string; text?: string }[] };
    const text = data.content?.find((c) => c.type === 'text')?.text?.trim().replace(/^["“]|["”]$/g, '') ?? '';
    if (!text || text.length > 60 || /\d|R\$|%/.test(text)) return fallback;
    return text;
  } catch {
    return fallback;
  }
}
