import { LAMPORTS_PER_SOL as L, runBot } from './vendor/makefun-bot.ts';
import type { Batch, BotState } from './vendor/makefun-bot.ts';

const BUY = L / 5n;
const MIN_REAL = 22n * L;
const MAX_TRADES = 2;
const TP = 1.3;
const SL = 0.45;
const MAX_HOLD = 150;
const SLIP = 10000;

type Entry = { price: number; slot: number; filled: boolean };

const tc = new Map<string, number>();
const ent = new Map<string, Entry>();
const done = new Set<string>();

function px(curve: { virtual_token_reserves: bigint; virtual_quote_reserves: bigint }): number {
  return curve.virtual_token_reserves === 0n
    ? 0
    : Number(curve.virtual_quote_reserves) / Number(curve.virtual_token_reserves);
}

function onBatch(state: BotState, batch: Batch) {
  const now = batch.slot;
  const orders: Array<Record<string, string | number | bigint>> = [];
  const cap = state.hello.caps.max_orders_per_batch;
  const tx = state.txFeeLamports();

  for (const fill of batch.fills) {
    if (fill.client_id.startsWith('_')) continue;
    const entry = ent.get(fill.mint);
    if (!entry) continue;
    if (fill.status === 'filled') entry.filled = true;
    if (fill.status === 'failed') {
      ent.delete(fill.mint);
      done.add(fill.mint);
    }
  }

  const ps = new Set<string>();
  const pb = new Set<string>();
  for (const pending of state.pending.values()) {
    if (pending.order.side === 'sell') ps.add(pending.order.mint);
    if (pending.order.side === 'buy') pb.add(pending.order.mint);
  }

  for (const [mint, entry] of ent) {
    if (orders.length >= cap) break;
    if (!entry.filled || ps.has(mint)) continue;
    const position = state.positions.get(mint);
    const curve = state.curves.get(mint);
    if (!position || !curve) {
      ent.delete(mint);
      continue;
    }
    const price = px(curve);
    const ratio = entry.price === 0 ? 1 : price / entry.price;
    if (ratio >= TP || ratio <= SL || now - entry.slot > MAX_HOLD) {
      orders.push({
        side: 'sell',
        mint,
        token_amount: position.token_amount,
        max_slippage_bps: SLIP,
        client_id: state.clientId(),
      });
      ent.delete(mint);
      done.add(mint);
    }
  }

  let slots = state.hello.caps.max_open_positions - state.committedPositionCount();
  let free = state.freeCashLamports();
  const candidates: string[] = [];
  for (const event of batch.events) {
    if (event.event !== 'TradeEvent') continue;
    const count = (tc.get(event.mint) ?? 0) + 1;
    tc.set(event.mint, count);
    const mint = event.mint;
    if (ent.has(mint) || done.has(mint) || state.positions.has(mint) || pb.has(mint) || count > MAX_TRADES) continue;
    const curve = state.curves.get(mint);
    if (!curve || curve.complete) continue;
    if (curve.real_quote_reserves < MIN_REAL || state.maxBuyLamports(mint) < BUY) continue;
    candidates.push(mint);
  }

  for (const mint of candidates) {
    if (slots <= 0 || orders.length >= cap || free < BUY + tx) break;
    const curve = state.curves.get(mint);
    if (!curve) continue;
    orders.push({
      side: 'buy',
      mint,
      quote_lamports: BUY,
      max_slippage_bps: SLIP,
      client_id: state.clientId(),
    });
    ent.set(mint, { price: px(curve), slot: now, filled: false });
    free -= BUY + tx;
    slots--;
  }

  return orders;
}

await runBot({ onBatch });
