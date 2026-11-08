import type { FetchLike } from './shopee.ts';

/**
 * Mercado Livre não tem API pública para gerar link de afiliado. Fluxo assistido:
 * você gera o link no Gerador de link do portal de afiliados e manda para o bot com /ml.
 * O Acha Tech tenta ler título, foto e preço da página; se não conseguir, usa o que você mandou.
 */

export interface MLParsed {
  link: string;
  title: string | null;
  price: number | null;
}

const ML_HOSTS = /(^|\.)(mercadolivre\.com(\.br)?|mercadolibre\.com|meli\.la)$/i;

export function isMercadoLivreUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return (u.protocol === 'https:' || u.protocol === 'http:') && ML_HOSTS.test(u.hostname);
  } catch {
    return false;
  }
}

/** Interpreta "/ml <link> | título opcional | preço opcional". */
export function parseMLCommand(text: string): MLParsed | { error: string } {
  const body = text.replace(/^\/ml(@\w+)?\s*/i, '').trim();
  if (!body) return { error: 'Mande assim: /ml LINK  (opcional: /ml LINK | nome do produto | 129,90)' };
  const [linkPart, titlePart, pricePart] = body.split('|').map((s) => s.trim());
  const link = linkPart.split(/\s+/)[0];
  if (!isMercadoLivreUrl(link)) return { error: 'Esse link não parece ser do Mercado Livre. Gere no portal de afiliados (Ferramentas > Gerador de link).' };
  let price: number | null = null;
  if (pricePart) {
    const n = Number(pricePart.replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
    if (Number.isFinite(n) && n > 0) price = Math.round(n * 100) / 100;
  }
  return { link, title: titlePart || null, price };
}

const decodeEntities = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

function meta(html: string, prop: string): string | null {
  const re = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${prop}["'][^>]*content=["']([^"']+)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name|itemprop)=["']${prop}["']`, 'i');
  const m = html.match(re) ?? html.match(re2);
  return m ? decodeEntities(m[1]).trim() : null;
}

export async function enrichML(link: string, fetcher: FetchLike = fetch): Promise<{ title: string | null; image: string | null; price: number | null }> {
  try {
    const res = await fetcher(link, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36',
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
    });
    if (!res.ok) return { title: null, image: null, price: null };
    const html = (await res.text()).slice(0, 600_000);
    const title = meta(html, 'og:title')?.replace(/\s*\|\s*Mercado Livre.*$/i, '') ?? null;
    const image = meta(html, 'og:image');
    const priceRaw = meta(html, 'price') ?? meta(html, 'product:price:amount');
    const price = priceRaw && Number.isFinite(Number(priceRaw)) ? Number(priceRaw) : null;
    return { title, image, price };
  } catch {
    return { title: null, image: null, price: null };
  }
}
