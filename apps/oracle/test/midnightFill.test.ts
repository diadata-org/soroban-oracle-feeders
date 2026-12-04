import { fillToWholeBatches, fillerCandidates } from '../src/midnightFill';

jest.mock('@repo/common', () => ({ MIDNIGHT_BATCH_SIZE: 10 }));

const symbols = [
  'NIGHT',
  'NEAR',
  'HYPE',
  'ZEC',
  'BNB',
  'BTC',
  'ETH',
  'SOL',
  'ADA',
  'DOT',
  'XRP',
  'TRX',
];
const prices = new Map(symbols.map((s, i) => [s, 100 + i]));
const published = new Map(symbols.map((s, i) => [s, 100 + i]));
const passAll = jest.fn(async () => true);

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('fillToWholeBatches', () => {
  it('fills a one-asset update to ten distinct assets', async () => {
    const update = new Map([['NIGHT', 101.5]]);
    const added = await fillToWholeBatches(update, published, prices, passAll);
    expect(update.size).toBe(10);
    expect(added).toHaveLength(9);
    expect(added).not.toContain('NIGHT');
    for (const symbol of added) {
      expect(update.get(symbol)).toBe(prices.get(symbol));
    }
  });

  it('fills the last batch of a longer update', async () => {
    const update = new Map(symbols.slice(0, 11).map((s) => [s, 1]));
    await fillToWholeBatches(update, published, prices, passAll);
    expect(update.size).toBe(12); // only 12 assets exist
    // the last batch is filled from the first one's distinct assets, so no warning
    expect(console.warn).not.toHaveBeenCalled();
  });

  it('warns when fewer than one batch of distinct assets exists', async () => {
    const few = new Map([['NIGHT', 1]]);
    await fillToWholeBatches(
      few,
      published,
      new Map([
        ['NIGHT', 1],
        ['NEAR', 2],
      ]),
      passAll,
    );
    expect(few.size).toBe(2);
    expect(console.warn).toHaveBeenCalled();
  });

  it('leaves full batches and empty updates alone', async () => {
    const full = new Map(symbols.slice(0, 10).map((s) => [s, 1]));
    expect(await fillToWholeBatches(full, published, prices, passAll)).toEqual([]);
    const empty = new Map<string, number>();
    expect(await fillToWholeBatches(empty, published, prices, passAll)).toEqual([]);
    expect(empty.size).toBe(0);
    expect(passAll).not.toHaveBeenCalled();
  });

  it('skips fillers the guardians reject and takes the next one', async () => {
    const update = new Map([['NIGHT', 101.5]]);
    const guard = jest.fn(async (symbol: string) => symbol !== 'NEAR');
    const added = await fillToWholeBatches(update, published, prices, guard);
    expect(update.size).toBe(10);
    expect(added).not.toContain('NEAR');
  });
});

describe('fillerCandidates', () => {
  it('puts unwritten assets first, then the ones that moved most', () => {
    const now = new Map([
      ['A', 100],
      ['B', 103],
      ['C', 101],
      ['D', 50],
      ['E', 0],
    ]);
    const before = new Map([
      ['A', 100],
      ['B', 100],
      ['C', 100],
    ]);
    expect(fillerCandidates(before, now, new Map([['C', 101]])).map(([s]) => s)).toEqual([
      'D',
      'B',
      'A',
    ]);
  });
});
