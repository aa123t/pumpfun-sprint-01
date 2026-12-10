import { LAMPORTS_PER_SOL, runBot } from './vendor/makefun-bot.ts';
import type { Batch, BotState } from './vendor/makefun-bot.ts';

const BUY = LAMPORTS_PER_SOL / 100n;
const HOLD = 4;

const heldAt = new Map<string, number>();
const mySells = new Map<string, string>();
const bought = new Set<string>();

function onBatch(state: BotState, batch: Batch) {
  const now = batch.slot;
  const orders: any[] = [];
  const cap = state.hello.caps.max_orders_per_batch;

  for (const fill of batch.fills) {
    if (fill.client_id.startsWith('_')) continue;
    const mint = mySells.get(fill.client_id);
    if (mint === undefined) continue;
    mySells.delete(fill.client_id);
    if (fill.status === 'filled') heldAt.delete(mint);
    else if (fill.status === 'failed' || fill.status === 'rejected') heldAt.set(mint, now - HOLD);
  }

  const pendingBuy = new Set<string>();
  const pendingSell = new Set<string>();
  for (const pending of state.pending.values()) {
    if (pending.order.side === 'buy') pendingBuy.add(pending.order.mint);
    else pendingSell.add(pending.order.mint);
  }

  for (const [mint, slot] of heldAt) {
    if (orders.length >= cap) break;
    if (now - slot < HOLD || pendingSell.has(mint)) continue;
    const position = state.positions.get(mint);
    if (position === undefined) {
      heldAt.delete(mint);
      continue;
    }
    const client_id = state.clientId();
    mySells.set(client_id, mint);
    orders.push({ side: 'sell', mint, token_amount: position.token_amount, max_slippage_bps: 10000, client_id });
  }

  let slots = state.hello.caps.max_open_positions - state.committedPositionCount();
  let free = state.freeCashLamports();
  const tx = state.txFeeLamports();
  const seen = new Set<string>();
  const candidates: string[] = [];
  for (const event of batch.events) {
    if (event.event !== 'TradeEvent') continue;
    const mint = event.mint;
    if (seen.has(mint)) continue;
    seen.add(mint);
    if (bought.has(mint) || heldAt.has(mint) || state.positions.has(mint) || pendingBuy.has(mint)) continue;
    const curve = state.curves.get(mint);
    if (curve === undefined || curve.complete) continue;
    if (state.maxBuyLamports(mint) < BUY) continue;
    if (curve.real_quote_reserves < 2n * LAMPORTS_PER_SOL) continue;
    candidates.push(mint);
  }

  for (const mint of candidates) {
    if (slots <= 0 || orders.length >= cap || free < BUY + tx) break;
    const client_id = state.clientId();
    orders.push({ side: 'buy', mint, quote_lamports: BUY, max_slippage_bps: 10000, client_id });
    heldAt.set(mint, now);
    bought.add(mint);
    free -= BUY + tx;
    slots--;
  }

  return orders;
}

// A mint is traded only once so repeated attempts cannot compound its risk.
// Waiting four slots gives a position time to develop before closing it.
// Wide slippage avoids avoidable rejects in rapidly moving replay curves.
await runBot({ onBatch });
