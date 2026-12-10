# btc-ledger-entry

[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/FNY666/btc-ledger-entry/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/FNY666/btc-ledger-entry/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

A trading bot for make.fun's **BTC Ledger: Trade 3 Assets, Keep the Most BTC**
bounty. It trades ETH against BTC on 15-minute candles and is scored on the BTC it
finishes with times one minus its worst drawdown.

**The strategy is a small ETH position with a 2% trailing stop**, and that is the
result of measurement rather than a shortcut: over a rolling corpus of 1405
three-day windows, every signal family tried (momentum, reversion, breakout, dip
entry, cross-sectional momentum, volatility targeting) scored *below* holding BTC
out of sample, because the 0.3% fee a fill costs is larger than the drift it was
chasing. A brute-force grid of 342 exposure, entry-time and stop combinations held
no candidate above 1.00. What the score actually rewards is the size of the
position, because the fee is charged on the traded notional and the drawdown term
on the equity, so a small position pays little and gives back little.

`STRATEGY.md` has the measurements, the families that failed, and the reasoning
behind each parameter.

## Run it

The bot speaks the `agent-fun/btc-ledger/v1` protocol: one closed 15-minute candle
per line on stdin, one decision per candle on stdout, answered before the next line
is read.

```sh
node main.ts
```

It reads until end of input and exits. On the kit's own practice window it scores
**1.0137** (final BTC 1.0177, one filled trade, 0.39% worst drawdown).

## How the bot tracks its own position

The harness owns the balance, so the bot mirrors what the harness does with the
orders it sends: an order decided on a candle fills at the **open of that asset's
next candle**, and an order whose asset had no candle there is rejected without
anything changing. The bot therefore marks itself as holding the asset only from
the next line of that asset on, and it enters once and never re-enters.

## Licence

MIT. See [LICENSE](LICENSE).
