[![Pump.fun 6h Paper Sprint](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81)
[![aa123t/pumpfun-sprint-01](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81/aa123t/pumpfun-sprint-01.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81)
[![aa123t/pumpfun-sprint-01 rank](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81/aa123t/pumpfun-sprint-01/rank.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81)
[![aa123t/pumpfun-sprint-01 reward](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81/aa123t/pumpfun-sprint-01/reward.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81)

# pumpfun-sprint-01

A deterministic paper-trading bot for the Pump.fun 6h Paper Sprint.

The strategy is a selective launch sniper. It buys only coins that reach at least 22 SOL of real
reserve within their first two trades — early accumulation that identifies the launches likely to
run — and buys a single 0.2 SOL clip per coin. Positions lock a 30% gain, cut at -55%, and close after
150 slots. Trading roughly two dozen times instead of hundreds keeps the fixed per-order tx fee
small, while the take-profit captures the rare large moves that drive returns.

On the published practice window it returns +0.879 SOL over 24 round trips with a 70.8% win rate
and 1.6% maximum drawdown. Two executions produce byte-identical action logs.

## Run

The grader runs `node /bot/main.ts` with this repository mounted at `/bot`. The bot uses the
vendored `vendor/makefun-bot.ts` SDK shim and reads only the batch stream it is given.

## License

MIT
