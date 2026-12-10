# Strategy

**A full-size RAY position with a 5% trailing stop, and nothing else.**

## What the bot does

1. On the first RAY candle line of the window it sends `{"action":"buy","pct":100}`:
   buy all of its holdings in RAY. The order fills at the open of RAY's next candle.
2. It then holds, answering `{"action":"hold"}` on every line.
3. If RAY's close falls 5% below the highest close it has seen since the entry, it
   sends `{"action":"sell","pct":100}` and closes the position. It does not re-enter.
4. Every position still open at the end of the window is sold by the harness at its
   latest close.

It trades RAY only; it ignores ETH and SOL.

## The objective: one window, and only the top three

The rules are explicit about how the prize is decided:

> The final replays the 15-minute candles that close from 2026-12-11T12:15Z through
> 2026-12-14T12:00Z. [...] The make.fun team records the candle data after entries
> close and replays it, scoring each entry [...] **Practice scores do not count toward
> the places.**

So the score that matters is a single number on a single window nobody has seen. And
nothing penalises a bad score: an entry that finishes last still finishes last. The
only thing that matters is the chance of finishing in the top three.

That is a different objective from maximising the average score, and it changes the
answer - which is why most of the analysis below is about **P(placing)** rather than
about mean score.

## The score, and what it rewards

    score = final BTC x (1 - worst drawdown)

Two consequences shape everything below.

**The starting 1 BTC is inside the running peak.** The equity curve starts at 1 BTC
before the first step, so a bot that ends below 1 pays its loss twice: once in the
final BTC and once in the drawdown. A bot that ends above 1 and gives nothing back
pays the drawdown only on its gains. The metric wants a monotone curve.

**A bot that never trades scores exactly 1.0000, and takes no prize.** The rules
require at least one filled trade of the bot's own. So the entry is forced, and the
only question is how much to risk and how to cap the drawdown.

## The field this entry has to beat

The dev board carries 8,413 scored entries. Inverting their fingerprints - a
buy-and-hold of one asset at one size has a fixed final BTC and drawdown on the
practice window, so a tuple that matches one identifies the policy - gives the field's
real shape:

* **7,529 distinct policies** over 8,413 entries, and they are not all different
  strategies: one policy is carried by **125** entries, one by 41, one by 37.
* The top **122** entries all report a final BTC of 1.4372 on the practice window.
  That is 99.8% of the perfect-foresight dynamic program's own value over that
  window's opens (1.4404): they solved the practice instance and hardcoded its
  schedule.
* Among the rest, the large clusters are ordinary causal bots: 41 entries run a plain
  100% ETH hold, 17 run a 60/20/20 split, 13 run 30/30/30.

### The hardcoded schedules are not the competition

Replaying the leaders' schedule at the same step indices over every rolling corpus
window scores **0.7597** on average, **0.7831** on the December windows and
**0.4490** at its worst. A hardcoded schedule is a bet on a window that is already
public, and the final window is not public. On the final window those 122 entries
will be at the bottom of the board, not the top.

### The real bar is the causal bots, and it is higher than it looks

The rules break ties like this:

> Places go by score, highest first. Equal scores go to the higher final BTC, then to
> the earlier receipt, then to the lower entry id.

So the third place is held by the entry with the third-highest score **in the multiset
of all the entries' scores**. A policy that forty entrants run fills forty of the
top slots with one score. An entry that *ties* the field's best score loses the
tie-break to whoever was received first.

This is the single most important measurement in this document, and it inverts the
obvious choice:

| candidate | P(places) on unseen windows | P(outright first) |
|---|---|---|
| RAY 100% plain hold | **0.0%** | 11.9% |
| RAY 100% with a 5% trailing stop | **5.1%** | 8.3% |
| RAY 20% round trip | 0.0% | 4.7% |
| ETH 100% plain hold | 0.0% | 3.4% |
| SOL 100% plain hold | 0.0% | 4.5% |
| a basket across all three assets | 0.0-1.4% | 0.1-0.8% |

A plain full-size hold **ties** the field's best on 11.9% of windows and places on
none of them, because the tie-break sends it behind the 41 entries that received the
same policy earlier. The trailing stop changes the score on exactly the windows where
it triggers, so the score becomes strictly higher or strictly lower - and a strictly
higher score places.

## Why RAY

Measured against the field over 1,404 rolling three-day windows of the aligned
corpus, a full-size hold places outright first on:

| asset | P(outright first) | mean score | worst window |
|---|---|---|---|
| **RAY** | **11.9%** | 0.9300 | 0.5478 |
| SOL | 4.5% | 0.9593 | 0.8257 |
| ETH | 3.4% | 0.9683 | 0.8610 |

RAY is the field's best asset by three times over. ETH has the best *mean* and the
best *floor*, and it is the wrong choice: the objective is one window, not the
average.

Picking the asset better does not work. A bot that waits, reads the trailing return
of all three assets, and puts everything in the strongest one places on 5.9% of
windows - worse than simply holding RAY. No causal read of the market beat the fixed
choice.

## Why all of it, and not a smaller position

The fee is 0.3% of the traded notional and the drawdown term is charged on the
equity, so a position of size *p* contributes roughly *p* x drift to the final BTC
and gives back roughly *p* x its own drawdown. A small position is a small bet on the
market's direction, and a small bet cannot beat the field's full-size holds:

| position | P(places) | mean score | worst window |
|---|---|---|---|
| 100% | 5.1% | 0.9538 | 0.8259 |
| 90% | 4.6% | 0.9581 | 0.8426 |
| 80% | 4.3% | 0.9626 | 0.8594 |
| 50% | 2.6% | 0.9762 | 0.9109 |
| 20% round trip | 0.0% | 0.9974 | 0.9875 |

The 20% round trip has the best worst-case score of anything measured, and it wins
nothing: on the board's real field it places on 0.0% of windows. It is the safe bet,
and the prize is not for the safe bet.

## Why the stop is 5%

The stop width was chosen on P(placing) against the board's multiset bar, over widths
from 2% to 20%:

| stop | P(places) | P(first) | last 30 | last 60 | last 100 | mean | worst |
|---|---|---|---|---|---|---|---|
| 2% | 0.0% | 6.3% | 0.0% | 0.0% | 0.0% | 0.9724 | 0.8259 |
| 3% | 2.7% | 3.6% | 3.3% | 3.3% | 2.0% | 0.9635 | 0.8259 |
| 4% | 4.8% | 6.8% | 26.7% | 13.3% | 8.0% | 0.9579 | 0.8259 |
| **5%** | **5.1%** | **8.3%** | **26.7%** | **15.0%** | **9.0%** | 0.9538 | 0.8259 |
| 5.5% | 4.7% | 8.0% | 23.3% | 13.3% | 8.0% | 0.9492 | 0.8196 |
| 6% | 3.5% | 7.1% | 6.7% | 5.0% | 3.0% | 0.9460 | 0.8196 |
| 7% | 1.1% | 6.8% | 0.0% | 0.0% | 0.0% | 0.9418 | 0.8196 |
| 10% | 0.6% | 8.9% | 0.0% | 0.0% | 0.0% | 0.9319 | 0.7441 |
| 20% | 0.0% | 11.9% | 0.0% | 0.0% | 0.0% | 0.9302 | 0.6176 |

4% to 5.5% is a plateau and 5% is the middle of it. A tighter stop fires so often
that it is really a short position; a wider one rarely fires and the policy becomes
the plain hold, which ties and places nowhere.

**The recency columns matter most.** The corpus ends 26.5 hours before the final
window opens, so the last 30, 60 and 100 windows are its nearest regime
neighbours, and they are the windows where the 4-5.5% plateau places best (26.7%,
15.0%, 9.0%). The plain hold places on 0.0% of all three.

## What was tried and rejected

Every one of these was measured out of sample, over the same 1,404 rolling windows,
and lost to the entry above:

| family | what was swept | result |
|---|---|---|
| momentum | close above/below its n-step mean, n in {2,4,8,16,32} | below holding BTC |
| reversion | the opposite signal | below holding BTC |
| breakout / dip / breakdown | threshold grids | below holding BTC |
| cross-asset momentum | buy the strongest of the three | 5.9% P(place), worse than fixed RAY |
| volatility targeting | size scaled by realised volatility | below holding BTC |
| volatility-adaptive stops | stop width scaled by volatility | below holding BTC |
| adaptive sizing | regime-classified sizing | worse than RAY 100% stop 5% |
| delayed entries | wait n steps, then commit | below holding BTC |
| pyramiding, laddered stops | add on the way up, layer stops | below holding BTC |
| baskets | 2- and 3-asset splits | 0.3-1.4% P(place) |
| re-entrant stops | stop out, buy back on a recovery | 3.1-3.5%, below the plain stop |
| walk-forward selection | pick the best policy per block | 51% in the first block, 2% in the next: selection overfits |

The reason the signal families lose is structural rather than bad luck: the aligned
corpus's apparent one-step autocorrelation (+0.09% on ETH, +0.40% on RAY) collapses
to +0.006% and +0.069% on the 78 non-overlapping windows, so it is a bid-ask bounce,
not an edge, and a round trip's 0.6% round-turn cost is larger than any drift the
signals chase.

## The instrument

The measurements use a rolling corpus of 1,404 three-day windows of 15-minute
candles for ETH, SOL and RAY against BTC, aligned to the venue's own clock: the
venue cuts each step's candle from the samples in the 15 minutes *ending* at the
step's close, and the corpus is shifted one step to match (return correlation at lag
-1: +0.844 ETH, +0.877 SOL, +0.883 RAY; ~0 at lag 0). The venue's opens and the
corpus's opens agree to 0.03-0.05%, and the venue's own practice window is replayed
through the exact integer ledger to check the instrument against the real thing.

## On the practice window

The kit's practice window gives this bot a score of **1.0404** (final BTC 1.0921,
one filled trade, 4.73% worst drawdown). The leaders' hardcoded schedules score
1.4372 on it. That comparison is the whole point of this entry: the practice window
is public, so it rewards memorising it, and the rules say the practice scores do not
count toward the places.

## The rules' bar

The entry needs at least one filled trade of its own. The entry buy is one; the
stop's sale, when it triggers, is another. On the practice window the bot fills one
order and the harness rejects none of its 864 answers.
