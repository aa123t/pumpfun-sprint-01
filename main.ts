import { LAMPORTS_PER_SOL as L, runBot } from './vendor/makefun-bot.ts';
import type { Batch, BotState } from './vendor/makefun-bot.ts';
// Launch sniper: buy only rapid early accumulation, lock 30%, cut losers fast.
const BUY=L/5n, MIN_REAL=22n*L, MAX_TRADES=2;
const TP=1.3, SL=0.45, MAX_HOLD=150, SLIP=10000;
const tc=new Map(), ent=new Map(), done=new Set();
const px=c=>{const v=c.virtual_token_reserves;return v===0n?0:Number(c.virtual_quote_reserves)/Number(v)};
function onBatch(s:BotState,b:Batch){
  const now=b.slot, orders:any[]=[], cap=s.hello.caps.max_orders_per_batch, tx=s.txFeeLamports();
  for(const f of b.fills){
    if(f.client_id.startsWith('_'))continue;
    if(f.status==='filled'&&ent.has(f.mint))ent.get(f.mint)!.filled=true;
    else if(f.status==='failed'&&ent.has(f.mint)){ent.delete(f.mint);done.add(f.mint)}
  }
  const ps=new Set<string>(),pb=new Set<string>();
  for(const p of s.pending.values()){if(p.order.side==='sell')ps.add(p.order.mint);else pb.add(p.order.mint)}
  for(const [m,info] of ent){
    if(orders.length>=cap)break;
    if(!info.filled||ps.has(m))continue;
    const pos=s.positions.get(m),c=s.curves.get(m);
    if(!pos||!c){ent.delete(m);continue}
    const p=px(c),r=info.price>0?p/info.price:1;
    if(r>=TP||r<=SL||now-info.slot>MAX_HOLD){
      const id=s.clientId();
      orders.push({side:'sell',mint:m,token_amount:pos.token_amount,max_slippage_bps:SLIP,client_id:id});
      ent.delete(m);done.add(m)
    }
  }
  let slots=s.hello.caps.max_open_positions-s.committedPositionCount(),free=s.freeCashLamports();
  const cands:string[]=[];
  for(const e of b.events){
    if(e.event!=='TradeEvent')continue;
    const m=e.mint,n=(tc.get(m)||0)+1;tc.set(m,n);
    if(ent.has(m)||done.has(m)||s.positions.has(m)||pb.has(m))continue;
    if(n>MAX_TRADES)continue;
    const c=s.curves.get(m);
    if(!c||c.complete)continue;
    if(c.real_quote_reserves<MIN_REAL)continue;
    if(s.maxBuyLamports(m)<BUY)continue;
    cands.push(m)
  }
  for(const m of cands){
    if(slots<=0||orders.length>=cap||free<BUY+tx)break;
    const c=s.curves.get(m)!,id=s.clientId();
    orders.push({side:'buy',mint:m,quote_lamports:BUY,max_slippage_bps:SLIP,client_id:id});
    ent.set(m,{price:px(c),slot:now,filled:false});free-=BUY+tx;slots--
  }
  return orders
}
await runBot({onBatch});
