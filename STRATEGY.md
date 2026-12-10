# Strategy

**A small ETH position with a 2% trailing stop.**

## What the bot does

1. On the first ETH candle line of the window it sends `{"action":"buy","pct":20}`:
   buy 20% of its holdings in ETH. The order fills at the open of ETH's next
   candle.
2. It then holds, answering `{"action":"hold"}` on every line.
3. If ETH's close falls 2% below the highest close it has seen since the entry, it
   sends `{"action":"sell","pct":100}` and closes the position. It does not re-enter.
4. Every position still open at the end of the window is sold by the harness at its
   latest close.

It trades ETH only; it ignores SOL and RAY.

## Why this and not something cleverer

The score is

    score = final BTC x (1 - worst drawdown)

so a position is worth holding only while the move it can make is worth more than
the drawdown it causes. The bot was designed by measuring, over a rolling corpus of
1405 three-day windows of 15-minute candles (ETH, SOL and RAY against BTC, the
same shape as the harness's own window), and by refusing every family whose
out-of-sample score was not above 1.

**There is no edge in the price series that a rule can harvest.** Every signal
family measured out of sample scored *below* holding BTC:

| family | out-of-sample score |
|---|---|
| momentum (price vs its 96-step mean) | 0.95 - 0.97 |
| reversion (buy the weakest asset at the window's start) | 0.96 - 0.99 |
| dip entry (buy on new lows) | 0.97 - 0.99 |
| breakout | 0.89 - 0.90 |
| cross-sectional momentum | 0.95 - 0.97 |
| volatility targeting | 0.94 - 0.96 |

The reason is arithmetic, not a failure to tune: a fill costs 0.3%, a round trip
costs 0.6% of the traded notional, and the three-day drift the signals were chasing
is of the same order. A brute-force grid of 342 combinations of asset, size, entry
step and trailing stop had **no** candidate whose December mean was above 1.00.

**What does decide the score is the size of the position.** The fee is charged on
the traded notional and the drawdown term on the equity, so a small position pays
little and gives back little:

| position in ETH | mean score | December mean | worst window | 10th percentile |
|---|---|---|---|---|
| 100% | 0.9683 | 0.9836 | 0.8610 | 0.9331 |
| 50% | 0.9840 | 0.9915 | 0.9292 | 0.9662 |
| 33% | 0.9894 | 0.9943 | 0.9530 | 0.9776 |
| 20% | 0.9935 | 0.9965 | 0.9714 | 0.9864 |

**The trailing stop then buys back the drawdown.** At 20% it lifts the mean from
0.9935 to 0.9945 and the December mean from 0.9965 to 0.9988, and it cuts the
worst window from 0.9714 to 0.9835.

**Why ETH.** Of the three assets it has the best December profile, which is the
regime the final window is in: ETH 0.9836, RAY 0.9610, SOL 0.9539. RAY's larger
upside is a September pump (RAY's 3-day drift is +9.7% in September, -0.8% in
October); it is not a property of the asset.

**Why 2% and not 3% or 5%.** The stop is measured, not chosen: at 20% exposure the
2% stop has the best December mean of the three (0.9988 against 0.9976 and 0.9954)
and the best 10th percentile. A wider stop lets the drawdown deepen; a tighter one
exits on noise and pays the fee again for nothing.

## The bar the rules set

"An entry needs at least one filled trade of its own." The entry buy is a filled
trade, and the stop's sale is a second one. The bot trades on the practice window
and on every window of the rolling corpus, so it always clears the bar.

## What the bot does not do

- It never trades SOL or RAY.
- It never re-enters after the stop.
- It never uses a signal, a price average or a time window: the only state it keeps
  is the highest close since its entry.
- It is deterministic: the harness runs every entry twice and the two runs must
  agree, so there is no randomness anywhere.

## Reproducing the measurements

The measurements behind every number above come from a window-parallel simulator
that reproduces the harness's arithmetic exactly (BigInt ledger, the fee floored
before the price division, the fill at the next candle's open, the score floored
once at the end), validated against the harness's own engine on the baseline bots.
It was cross-checked against the kit's own practice dataset: the kit's candles come
from Solana DEX pool state while the corpus is Binance 15-minute klines, and the two
agree on level (the BTC-quoted ratio is 1.0002 for ETH, 1.0001 for SOL, 1.0000 for
RAY), on volatility (within 20%) and on the practice window's three-day change
(ETH +9.51% in the kit, +9.59% in the corpus).
