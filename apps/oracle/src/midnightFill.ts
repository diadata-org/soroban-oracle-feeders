import { MIDNIGHT_BATCH_SIZE } from '@repo/common';

/**
 * Midnight rejects contract calls that write only one or two distinct assets with
 * `1010: Invalid Transaction: Custom error: 231` (OutsideTimeToDismiss, midnight-ledger#838). The
 * contract takes exactly MIDNIGHT_BATCH_SIZE entries, and a batch padded by repeating its own
 * entries fails, while batches of distinct assets go through. So when only a few assets deviated,
 * the update is filled up to whole batches with the current prices of other assets.
 *
 * Fillers are taken in order of how far they have moved since they were last written, and each one
 * must pass the same guardian check as a deviation update, so writing it is the same as an early
 * mandatory update. Returns the symbols that were added.
 */
export async function fillToWholeBatches(
  update: Map<string, number>,
  published: Map<string, number>,
  prices: Map<string, number>,
  passesGuardians: (symbol: string, price: number) => Promise<boolean>,
  batchSize = MIDNIGHT_BATCH_SIZE,
): Promise<string[]> {
  const added: string[] = [];
  if (update.size === 0) {
    return added;
  }

  const target = Math.ceil(update.size / batchSize) * batchSize;
  for (const [symbol, price] of fillerCandidates(published, prices, update)) {
    if (update.size >= target) {
      break;
    }
    if (await passesGuardians(symbol, price)) {
      update.set(symbol, price);
      added.push(symbol);
    }
  }

  if (added.length) {
    console.log(`Filling the Midnight update with current prices of: ${added.join(', ')}`);
  }
  // A short last batch is filled with other assets of the same update, so its entries are still
  // distinct; only an update of fewer assets than one batch has to repeat entries.
  if (update.size < batchSize) {
    console.warn(
      `Only ${update.size} distinct assets can be written; the Midnight batch repeats entries ` +
        'and may be rejected with custom error 231',
    );
  }
  return added;
}

// Assets not yet in the update, the ones that moved most since they were last written first (never
// written: first of all).
export function fillerCandidates(
  published: Map<string, number>,
  prices: Map<string, number>,
  update: Map<string, number>,
): [string, number][] {
  const drift = (symbol: string, price: number) => {
    const old = published.get(symbol);
    return old ? Math.abs(price - old) / old : Infinity;
  };
  return [...prices.entries()]
    .filter(([symbol, price]) => !update.has(symbol) && price > 1e-8)
    .sort(([a, pa], [b, pb]) => drift(b, pb) - drift(a, pa));
}
