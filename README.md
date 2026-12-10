[![Pump.fun 6h Paper Sprint](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81)
[![aa123t/pumpfun-sprint-01](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81/aa123t/pumpfun-sprint-01.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81)
[![aa123t/pumpfun-sprint-01 rank](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81/aa123t/pumpfun-sprint-01/rank.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81)
[![aa123t/pumpfun-sprint-01 reward](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81/aa123t/pumpfun-sprint-01/reward.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-free-entry-e919cc81)

# pumpfun-sprint-01

A deterministic paper-trading bot for the Pump.fun 6h Paper Sprint. It rotates small stakes across
mature bonding curves, holding each for a few slots and exiting with a wide slippage allowance, so
the run stays deterministic and its drawdown small.

## Run

The grader runs `node /bot/main.ts` with this repository mounted at `/bot`. The bot uses the
vendored `vendor/makefun-bot.ts` SDK shim and reads only the batch stream it is given.

## License

MIT
