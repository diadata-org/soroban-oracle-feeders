import nock from 'nock';

// config.ts reads the environment at import time, so it has to be set before the module loads.
process.env.ASSETS ||= 'Bitcoin§0x0000000000000000000000000000000000000000§BTC';
process.env.STACKS_RPC_URL = 'https://primary.stacks.test';
process.env.STACKS_BACKUP_RPC_URL = 'https://backup.stacks.test';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { getAccountNonce } = require('../src/oracles/stacks');

const ADDRESS = 'SP1G48FZ4Y7JY8G2Z0N51QTCYGBQ6F4J43J77BQC0';
const PATH = `/extended/v1/address/${ADDRESS}/nonces`;

const nonces = (lastExecuted: number | null) => ({
  last_mempool_tx_nonce: null,
  last_executed_tx_nonce: lastExecuted,
  possible_next_nonce: lastExecuted === null ? 0 : lastExecuted + 1,
  detected_missing_nonces: [],
  detected_mempool_nonces: [],
});

describe('Stacks Oracle - getAccountNonce', () => {
  beforeAll(() => nock.disableNetConnect());
  afterEach(() => nock.cleanAll());
  afterAll(() => nock.enableNetConnect());

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('returns the last executed nonce + 1', async () => {
    nock('https://primary.stacks.test').get(PATH).reply(200, nonces(80485));

    await expect(getAccountNonce(ADDRESS, 0)).resolves.toBe(80486n);
  });

  it('ignores mempool txs, as the previous lookup did', async () => {
    nock('https://primary.stacks.test')
      .get(PATH)
      .reply(200, { ...nonces(80485), last_mempool_tx_nonce: 80486, possible_next_nonce: 80487 });

    await expect(getAccountNonce(ADDRESS, 0)).resolves.toBe(80486n);
  });

  it('returns 0 for an account that has never executed a tx', async () => {
    nock('https://primary.stacks.test').get(PATH).reply(200, nonces(null));

    await expect(getAccountNonce(ADDRESS, 0)).resolves.toBe(0n);
  });

  it('retries a 504 on the same RPC', async () => {
    nock('https://primary.stacks.test')
      .get(PATH)
      .twice()
      .reply(504, { title: 'Error 504: Gateway time-out' })
      .get(PATH)
      .reply(200, nonces(80485));

    await expect(getAccountNonce(ADDRESS, 0)).resolves.toBe(80486n);
    expect(nock.isDone()).toBe(true);
  });

  it('falls back to the backup RPC when the primary keeps failing', async () => {
    nock('https://primary.stacks.test').get(PATH).times(3).reply(504);
    nock('https://backup.stacks.test').get(PATH).reply(200, nonces(80485));

    await expect(getAccountNonce(ADDRESS, 0)).resolves.toBe(80486n);
    expect(nock.isDone()).toBe(true);
  });

  it('throws a short error once every RPC is exhausted', async () => {
    nock('https://primary.stacks.test').get(PATH).times(3).reply(504);
    nock('https://backup.stacks.test').get(PATH).times(3).reply(503);

    await expect(getAccountNonce(ADDRESS, 0)).rejects.toThrow(
      'Nonce lookup failed on every Stacks RPC: HTTP 503',
    );
    expect(nock.isDone()).toBe(true);
  });
});
