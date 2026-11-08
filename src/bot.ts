import type { Config, Env, State } from './types.ts';
import type { TelegramClient, TgUpdate } from './telegram.ts';
import { parseMLCommand } from './mercadolivre.ts';
import { brl, escapeHtml } from './copy.ts';
import { summarize } from './reports.ts';
import { localDay } from './time.ts';
import { log } from './store.ts';

export const HELP = [
  '<b>Acha Tech — comandos</b>',
  '',
  '/status — como está o robô agora',
  '/relatorio — comissões de ontem, 7 e 30 dias',
  '/pausar — para de postar',
  '/retomar — volta a postar',
  '/agora — posta na próxima rodada, sem esperar o intervalo',
  '/ml LINK — agenda um link de afiliado do Mercado Livre',
  '/fila — mostra os links do Mercado Livre na fila',
  '',
  'O robô lê seus comandos a cada rodada (cerca de 15 minutos).',
].join('\n');

export function ownerOf(state: State, env: Env): number | null {
  return env.telegramOwnerId ?? state.telegram.ownerId;
}

export function statusText(state: State, config: Config, now: Date): string {
  const today = localDay(now, config.fusoHorario);
  const count = state.schedule.day === today ? state.schedule.countToday : 0;
  const next = state.schedule.nextPostAt
    ? new Intl.DateTimeFormat('pt-BR', { timeZone: config.fusoHorario, hour: '2-digit', minute: '2-digit' }).format(new Date(state.schedule.nextPostAt))
    : 'na próxima rodada';
  const lines = [
    '<b>Status do Acha Tech</b>',
    '',
    `Canal: ${state.telegram.channelTitle ? escapeHtml(state.telegram.channelTitle) : 'não conectado — adicione o bot como administrador do canal'}`,
    `Postagem: ${state.paused.telegram ? `pausada (${escapeHtml(state.paused.reason ?? 'manual')})` : 'ligada'}`,
    `Posts hoje: ${count}/${config.disparo.tetoDiarioPorCanal}`,
    `Próximo post: ${state.paused.telegram ? '—' : next}`,
    `Produtos no catálogo: ${state.catalog.products.length}`,
    `Links do Mercado Livre na fila: ${state.mlQueue.filter((m) => m.status === 'pendente').length}`,
  ];
  const errs = state.log.filter((l) => l.level === 'erro').slice(-2);
  if (errs.length) lines.push('', '<b>Últimos erros</b>', ...errs.map((e) => `• ${escapeHtml(e.msg)}`));
  return lines.join('\n');
}

export function reportText(state: State, config: Config, now: Date): string {
  if (!state.reports.updatedAt) return 'Ainda não há relatório da Shopee. Ele aparece depois que a conexão com a Open API estiver ativa.';
  const today = localDay(now, config.fusoHorario);
  const yesterday = localDay(new Date(now.getTime() - 86_400_000), config.fusoHorario);
  const y = state.reports.days[yesterday];
  const w = summarize(state.reports.days, today, 7);
  const m = summarize(state.reports.days, today, 30);
  return [
    '<b>Comissões Shopee</b>',
    '',
    `Ontem: ${brl(y?.commission ?? 0)} · ${y?.orders ?? 0} pedidos`,
    `7 dias: ${brl(w.commission)} · ${w.orders} pedidos`,
    `30 dias: ${brl(m.commission)} · ${m.orders} pedidos`,
    '',
    `Vindo do Acha Tech (30 dias): ${brl(m.appCommission)} · ${m.appOrders} pedidos`,
    '',
    'Valores estimados; a Shopee confirma depois da entrega. Comissões do Mercado Livre ficam no portal do Mercado Livre.',
  ].join('\n');
}

/** Processa as mensagens recebidas pelo bot desde a última rodada. */
export async function handleUpdates(updates: TgUpdate[], state: State, config: Config, env: Env, tg: TelegramClient, now: Date): Promise<void> {
  for (const u of updates) {
    state.telegram.offset = Math.max(state.telegram.offset, u.update_id + 1);

    if (u.my_chat_member) {
      const m = u.my_chat_member;
      const isTarget = m.chat.type === 'channel' || m.chat.type === 'supergroup' || m.chat.type === 'group';
      if (!isTarget) continue;
      const owner = ownerOf(state, env);
      if (m.new_chat_member.status === 'administrator') {
        if (owner && m.from.id !== owner) {
          log(state, 'aviso', `Bot adicionado em "${m.chat.title}" por outra pessoa — ignorado`, now);
          continue;
        }
        state.telegram.channelId = m.chat.id;
        state.telegram.channelTitle = m.chat.title ?? 'canal';
        if (!owner) state.telegram.ownerId = m.from.id;
        log(state, 'info', `Canal conectado: ${m.chat.title}`, now);
        await tg.sendMessage(m.from.id, `✅ Canal <b>${escapeHtml(m.chat.title ?? '')}</b> conectado. O Acha Tech vai começar a postar dentro da janela de horário.`).catch(() => {});
      } else if ((m.new_chat_member.status === 'left' || m.new_chat_member.status === 'kicked' || m.new_chat_member.status === 'member') && m.chat.id === state.telegram.channelId) {
        state.telegram.channelId = null;
        state.telegram.channelTitle = null;
        log(state, 'aviso', `O bot deixou de ser administrador de "${m.chat.title}"`, now);
      }
      continue;
    }

    const msg = u.message;
    if (!msg?.text || msg.chat.type !== 'private' || !msg.from) continue;
    const text = msg.text.trim();
    const cmd = text.split(/\s+/)[0].toLowerCase().replace(/@\w+$/, '');
    let owner = ownerOf(state, env);

    if (!owner && cmd === '/start') {
      state.telegram.ownerId = msg.from.id;
      owner = msg.from.id;
      log(state, 'info', 'Dono do bot registrado', now);
      await tg.sendMessage(
        msg.chat.id,
        `Oi! Eu sou o robô do <b>Acha Tech</b> e agora só obedeço você.\n\nPróximo passo: crie um canal no Telegram, entre em Administradores e adicione este bot com permissão de postar.\n\n${HELP}`,
      );
      continue;
    }
    if (msg.from.id !== owner) {
      await tg.sendMessage(msg.chat.id, 'Este bot é privado.').catch(() => {});
      continue;
    }

    switch (cmd) {
      case '/start':
      case '/ajuda':
      case '/help':
        await tg.sendMessage(msg.chat.id, HELP);
        break;
      case '/status':
        await tg.sendMessage(msg.chat.id, statusText(state, config, now));
        break;
      case '/relatorio':
        await tg.sendMessage(msg.chat.id, reportText(state, config, now));
        break;
      case '/pausar':
        state.paused = { telegram: true, reason: 'pausado por você' };
        log(state, 'info', 'Postagem pausada pelo dono', now);
        await tg.sendMessage(msg.chat.id, '⏸ Postagem pausada. Mande /retomar para voltar.');
        break;
      case '/retomar':
        state.paused = { telegram: false, reason: null };
        state.consecutiveFailures = 0;
        log(state, 'info', 'Postagem retomada pelo dono', now);
        await tg.sendMessage(msg.chat.id, '▶️ Postagem retomada.');
        break;
      case '/agora':
        state.schedule.nextPostAt = null;
        await tg.sendMessage(msg.chat.id, 'Ok! Vou postar na próxima rodada (se estiver dentro da janela de horário).');
        break;
      case '/fila': {
        const pend = state.mlQueue.filter((m) => m.status === 'pendente');
        await tg.sendMessage(
          msg.chat.id,
          pend.length ? `<b>Fila do Mercado Livre</b>\n\n${pend.map((m, i) => `${i + 1}. ${escapeHtml(m.title ?? m.link)}`).join('\n')}` : 'A fila do Mercado Livre está vazia.',
        );
        break;
      }
      case '/ml': {
        const parsed = parseMLCommand(text);
        if ('error' in parsed) {
          await tg.sendMessage(msg.chat.id, parsed.error);
          break;
        }
        if (state.mlQueue.some((m) => m.link === parsed.link && m.status === 'pendente')) {
          await tg.sendMessage(msg.chat.id, 'Esse link já está na fila.');
          break;
        }
        state.mlQueue.push({
          id: `ml${now.getTime()}${state.mlQueue.length}`,
          link: parsed.link,
          title: parsed.title,
          price: parsed.price,
          image: null,
          addedAt: now.toISOString(),
          status: 'pendente',
        });
        log(state, 'info', 'Link do Mercado Livre adicionado à fila', now);
        await tg.sendMessage(msg.chat.id, '✅ Link do Mercado Livre na fila. Ele entra antes dos produtos da Shopee.');
        break;
      }
      default:
        await tg.sendMessage(msg.chat.id, `Não conheço esse comando.\n\n${HELP}`);
    }
  }
}
