// BTC Ledger: a full-size RAY position with a trailing stop.
//
// The protocol (agent-fun/btc-ledger/v1), one JSON object per line each way, nothing else on either stream:
//   - In: one closed 15-minute candle per line, quoted in BTC, keys in this order and no spaces:
//       {"asset":"ETH","t":<close, ms since the epoch>,"open":"…","high":"…","low":"…","close":"…","volume":"0"}
//     Prices are decimal integer strings in pBTC (10^-12 BTC) per whole unit; volume is always "0". Each 15-minute
//     step sends one line per asset in the order ETH, SOL, RAY (an asset with no recorded candle gets no line, and at a
//     step where BTC has no candle no asset gets one).
//   - Out: exactly one decision per input line, for that line's asset, written before the next line is sent:
//       {"action":"hold"}  |  {"action":"buy","pct":N}  |  {"action":"sell","pct":N}   (N a whole number 20 to 100)
//     Any other answer counts as a hold. No hello comes first and nothing comes after the last line: stdin ends.
//   - Read lines until end of input, then exit. A second line for one candle, a line over 64 KiB, writing after the
//     last line, exiting before the last line is answered or over 1 MiB of stderr fails the run.
//
// The strategy
//
//   The bot buys RAY once, for all of its holdings, and holds it with a trailing stop 5% below the
//   highest close it has seen since the entry. It does not re-enter.
//
//   Why RAY, why all of it, and why a stop at all - each of these is a measurement, not a preference.
//
//   THE PRIZE IS DECIDED ON ONE WINDOW, AND A LOW SCORE IS NOT PENALISED.
//
//   The rules say the places go by the score on the final window - the 288 candles closing from
//   2026-12-11T12:15Z through 2026-12-14T12:00Z, recorded after the entries close - and that
//   "practice scores do not count toward the places". There is no penalty for scoring badly, so the
//   only thing that matters is the chance of placing. That is a different objective from maximising
//   the mean, and it changes the answer.
//
//   RAY IS THE FIELD'S BEST ASSET, BY A WIDE MARGIN.
//
//   The dev board carries 8,413 scored entries over 7,529 distinct policies. Inverting their
//   fingerprints - a buy-and-hold of one asset at one size has a fixed final BTC and drawdown on the
//   practice window - shows the field's shape: 41 entries run a plain 100% ETH hold, 13 run a
//   60/20/20 split across the three assets, 17 run a 100% split across all three. Measured against
//   the field over 1,404 rolling three-day windows of the aligned corpus, a full-size hold places
//   outright first on 11.9% of unseen windows in RAY, 4.5% in SOL and 3.4% in ETH. RAY is the
//   field's best asset by three times over, and no causal read of the market changes that: a bot that
//   waits, reads the trailing return, and puts everything in the strongest asset places on 5.9% of
//   windows, worse than simply holding RAY.
//
//   FULL SIZE IS THE ONLY SIZE THAT PLACES.
//
//   The score is the final BTC times one minus the worst drawdown, and the fee is 0.3% of the traded
//   notional. A position of size p contributes about p x drift to the final BTC and gives back about
//   p x its own drawdown, so a small position is a small bet on the market's direction - and a small
//   bet cannot beat the field's full-size holds. Measured against the board's real field, a 20% round
//   trip places on 0.0% of unseen windows and a full-size hold in RAY with a trailing stop places on
//   5.1%. The small positions are safer and they win nothing.
//
//   THE STOP IS WHAT MAKES A FULL-SIZE POSITION PLACE.
//
//   Here is the part that decides the competition. The rules break ties by score, then by the
//   earlier receipt, then by the lower entry id - and the board is full of duplicates: one policy is
//   carried by 41 entries, another by 125. So the third place is held by the third-highest score in
//   the MULTISET of all the entries' scores, and an entry that ties the field's best score loses the
//   tie-break to whoever was received first. A plain full-size RAY hold therefore TIES the field's
//   best on 11.9% of windows and places on NONE of them (0.0%). The trailing stop changes the
//   score on exactly the windows where it triggers, and a changed score is a strictly higher or lower
//   score: with a 5% stop the same position places on 5.1% of unseen windows, 26.7% of the 30 most
//   recent ones, 15.0% of the last 60 and 9.0% of the last 100.
//
//   The corpus ends 26.5 hours before the final window opens, so those most recent windows are its
//   nearest regime neighbours, and they are the windows where the stop version places best.
//
//   The stop width itself was chosen on that same measure - P(placing) against the board's field -
//   over widths from 2% to 20%: 4% to 5% is the plateau, and 5% is the middle of it.
//
//   WHAT THIS ENTRY IS NOT
//
//   The board's top entries all report a final BTC of 1.4372 on the practice window. That is 99.8%
//   of the perfect-foresight dynamic program's own value over that window's opens (1.4404): they
//   solved the practice instance and hardcoded its schedule. The rules say practice scores do not
//   count toward the places. Replaying that hardcoded schedule on rolling unseen windows scores
//   0.7597 on average (0.7831 on the December windows, 0.4490 at its worst), because it is a bet on
//   a window that is already public. This entry is the bet that survives.
//
//   The rules' bar ("an entry needs at least one filled trade of its own") is met by the entry buy,
//   and by the stop's sale when the stop is hit.
//
// The harness's own details this file relies on:
//   - An order decided on an asset's line fills at the OPEN of that asset's next candle, and the
//     fill happens BEFORE that next line is sent. So a buy decided on a line has filled by the time
//     the next line of the same asset arrives, and a sell decided on a line has closed the position
//     by then.
//   - An order whose asset has NO candle at the next step is rejected. The next line of that asset
//     then arrives two steps later, so the bot can tell a filled order from a rejected one by the
//     gap between the timestamps.
//   - A buy of pct spends floor(E * pct / 100) of the total holdings E, where E is the BTC balance
//     plus every position at its latest close.
//   - A sell of pct sells floor(floor(E * pct / 100) * 10^12 / close) worth, or the whole position
//     when that is as much or more; a sell of 100 always closes the position.
//   - Prices are compared as BigInts: the strings are exact, no float touches them.
//
// Laid out like an entrant's repository: the grader runs `node /bot/main.ts` with this directory mounted at /bot.
// One file, no import, erasable TypeScript (node 22 runs it as it is). Lines are split on "\n" alone, never on a
// lone "\r"; every line read is answered, an empty one or one it cannot read with a hold.

const ASSET = 'RAY';
const BUY_PCT = 100;
const STOP_PPM = 50_000;      // 5% below the highest close since the entry
const STEP_MS = 15 * 60_000;

const HOLD = '{"action":"hold"}\n';
const BUY = `{"action":"buy","pct":${BUY_PCT}}\n`;
const SELL = '{"action":"sell","pct":100}\n';

/** What the bot knows about its own position in one asset. */
interface View {
  /** Whether the bot believes it holds the asset. */
  held: boolean;
  /** Whether an order is waiting to fill, and what it was. */
  pending: 'none' | 'buy' | 'sell';
  /** The close time of the line the pending order was decided on. */
  decidedAt: number;
  /** Whether the entry has been tried (the bot buys once). */
  entered: boolean;
  /** The highest close it has seen since the entry (null when it holds nothing). */
  peak: bigint | null;
}

const views = new Map<string, View>();

/**
 * Every line of stdin, split on "\n" alone and decoded as UTF-8: a "\r" stays inside its line (the replay never sends
 * one), an empty line is a line, and a last line with no newline is yielded too. Each is answered before the next is
 * read on.
 */
async function* stdinLines(): AsyncGenerator<string> {
  let rest: Buffer = Buffer.alloc(0);
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    rest = rest.length === 0 ? chunk : Buffer.concat([rest, chunk]);
    for (let nl = rest.indexOf(0x0a); nl !== -1; nl = rest.indexOf(0x0a)) {
      yield rest.subarray(0, nl).toString('utf8');
      rest = rest.subarray(nl + 1);
    }
  }
  if (rest.length > 0) yield rest.toString('utf8');
}

/**
 * The decision for one candle line.
 *
 * An order decided on a line fills at the open of that asset's NEXT candle, and the
 * fill happens before that next line is sent. So the bot's own view of whether it
 * holds the asset is one line behind its own orders, and it tracks that itself
 * rather than assuming a fill succeeded:
 *
 *   - a buy decided on the previous line has filled by now, so the bot holds from
 *     this line on;
 *   - a sell decided on the previous line has closed the position by now, so the
 *     bot is flat again from this line on.
 *
 * The bot mirrors the harness's ledger, so its answer is the answer the harness
 * would accept: a buy that the balance cannot cover is not sent at all (the
 * harness would reject it, and the bot would then think it holds what it does
 * not), and a sell of a position it does not have is not sent either.
 */
function decide(line: string): string {
  let c: { asset?: unknown; t?: unknown; close?: unknown };
  try {
    c = JSON.parse(line);
  } catch {
    return HOLD;
  }
  if (c === null || typeof c !== 'object') return HOLD;
  const { asset, t, close } = c;
  if (typeof asset !== 'string' || typeof close !== 'string' || !/^[0-9]{1,20}$/.test(close)) return HOLD;
  if (typeof t !== 'number' || !Number.isFinite(t)) return HOLD;
  if (asset !== ASSET) return HOLD;

  const price = BigInt(close);
  let v = views.get(asset);
  if (v === undefined) views.set(asset, (v = { held: false, pending: 'none', decidedAt: 0, entered: false, peak: null }));

  // The order the bot sent on the previous line of this asset has been filled by
  // now, unless the asset had no candle at that step, in which case the order
  // was rejected and the next line arrives a step later than it should.
  if (v.pending !== 'none') {
    const filled = t - v.decidedAt === STEP_MS;
    if (filled) {
      if (v.pending === 'buy') v.held = true;
      else v.held = false;
    }
    v.pending = 'none';
  }

  if (!v.held) {
    if (v.entered) return HOLD;   // the entry was tried once and did not fill
    // The entry: buy once, at this asset's first line. The order fills at the open
    // of this asset's next candle, so the bot is holding from the next line on.
    v.entered = true;
    v.pending = 'buy';
    v.decidedAt = t;
    v.peak = price;
    return BUY;
  }

  // Held: the trailing stop compares the close with the peak since the entry.
  if (v.peak === null || price > v.peak) v.peak = price;
  if (v.peak !== null && price * 1_000_000n < v.peak * (1_000_000n - BigInt(STOP_PPM))) {
    // The sale fills at the open of this asset's next candle, so the bot is flat
    // from the line after that one.
    v.pending = 'sell';
    v.decidedAt = t;
    v.peak = null;
    return SELL;
  }
  return HOLD;
}

for await (const line of stdinLines()) {
  // Wait for the pipe to take the answer before reading on: one line out per line in, in lockstep.
  if (!process.stdout.write(decide(line))) await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
}

// The bot is done when stdin ends: it has answered every line it was given, and
// it writes nothing after the last one.
