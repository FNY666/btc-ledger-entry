# btc-ledger-entry

[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/FNY666/btc-ledger-entry/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/FNY666/btc-ledger-entry/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

A trading bot for make.fun's **BTC Ledger: Trade 3 Assets, Keep the Most BTC**
bounty. It trades RAY against BTC on 15-minute candles and is scored on the BTC it
finishes with times one minus its worst drawdown.

**The strategy is a full-size RAY position with a 5% trailing stop**, and that is the
result of measurement rather than a shortcut.

The rules say the places are decided on the **final** window - the 288 candles closing
from 2026-12-11T12:15Z through 2026-12-14T12:00Z, recorded after the entries close -
and that "practice scores do not count toward the places". Nothing penalises a low
score, so the objective is not the average score but the chance of finishing in the
top three of one window nobody has seen. That changes the answer twice over.

**RAY, and all of it.** Over a rolling corpus of 1404 three-day windows, a full-size
hold finishes outright first on 11.9% of unseen windows in RAY, against 4.5% in SOL
and 3.4% in ETH. Every signal family tried - momentum, reversion, breakout, dip
entry, cross-asset momentum, volatility targeting, adaptive sizing, baskets - landed
at or below holding BTC out of sample, because the 0.3% fee a round trip costs is
larger than the drift it chases. A small position is a small bet on the market's
direction, and a small bet cannot beat the field's full-size holds: a 20% round trip
places on 0.0% of unseen windows.

**The stop, because of the tie-break.** The board's 8,413 entries carry 7,529
distinct policies, and some are carried by many entrants - one by 41, another by 125.
Equal scores go to the earlier receipt, so the third place is the third-highest
score in the *multiset* of the entries' scores, and an entry that merely ties the
field's best loses to whoever was received first. A plain full-size hold therefore
**ties** the field's best on 11.9% of windows and places on **none** of them. The
trailing stop changes the score on exactly the windows where it triggers, so the
score becomes strictly higher or strictly lower, and a strictly higher score places:
with a 5% stop the same position places on 5.1% of unseen windows, 26.7% of the 30
most recent ones (the corpus ends 26.5 hours before the final window opens, so those
are its nearest neighbours) and 9.0% of the last 100.

The stop width was chosen on that same measure - the chance of placing against the
board's real field - over widths from 2% to 20%. 4% to 5.5% is a plateau, and 5% is
the middle of it.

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
**1.0404** (final BTC 1.0921, one filled trade, 4.73% worst drawdown). The
leaderboard's top entries score 1.4372 there - they solved the public practice
window and hardcoded its schedule, which is a bet on a window that is already known.

## How the bot tracks its own position

The harness owns the balance, so the bot mirrors what the harness does with the
orders it sends: an order decided on a candle fills at the **open of that asset's
next candle**, and an order whose asset had no candle there is rejected without
anything changing. The bot therefore marks itself as holding the asset only from the
next line of that asset on, and it enters once and never re-enters.

## Licence

MIT. See [LICENSE](LICENSE).
