// Midnight oracle client. The Midnight SDK leaves wallet sync, DUST fee balancing and provider wiring
// to the caller; this follows the DIA Midnight oracle repository (oracle-cli/src/api.ts and cli.ts),
// with each function naming the one it mirrors, so fixes there can be carried over.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as bip39 from 'bip39';
import * as Rx from 'rxjs';
import { WebSocket } from 'ws';
import type { WalletFacade, FacadeState } from '@midnight-ntwrk/wallet-sdk-facade';
import type { ZswapSecretKeys } from '@midnightntwrk/ledger-v9';
import type { WalletSeeds } from '@midnight-ntwrk/wallet-sdk-hd';
import type { UnshieldedKeystore } from '@midnight-ntwrk/wallet-sdk-unshielded-wallet';
import type * as OracleContract from './midnight/managed/oracle/contract';

// Mirrors `OracleValue` in oracle.compact
export type MidnightOracleValue = { value: bigint; timestamp: bigint };

// The oracle contract takes a fixed-width `Vector<10, [key, value]>` (Compact has no dynamic vectors
// as circuit arguments), so every batch update carries exactly this many entries.
export const MIDNIGHT_BATCH_SIZE = 10;
// Circuits whose verifier key the committee normally keeps off the chain (see joinZkConfigProvider).
const MIDNIGHT_WINDOW_CIRCUITS: readonly string[] = ['set_max_clock_ahead'];

// Compiled output of `oracle.compact` (contract JS, prover/verifier keys and ZKIR), copied from
// contract/src/managed/oracle of the Midnight oracle repository. Resolved against `src` so it works
// from both `build` and ts-jest.
export const MIDNIGHT_ORACLE_ARTIFACTS = path.resolve(
  __dirname,
  '..',
  'src',
  'midnight',
  'managed',
  'oracle',
);

// common-types.ts: OraclePrivateStateId
const PRIVATE_STATE_ID = 'oraclePrivateState';

// tsc rewrites `import()` into `require()` when targeting CommonJS, but the Midnight SDK is ESM-only
// (most packages have no `require` export condition), so the native dynamic import is kept out of
// the compiler's reach.
const importEsm = new Function('specifier', 'return import(specifier)') as <T>(
  specifier: string,
) => Promise<T>;

export type MidnightOracleConfig = {
  networkId: string;
  indexerUrl: string;
  indexerWsUrl: string;
  nodeUrl: string;
  proofServerUrl: string;
  seed: string; // BIP-39 mnemonic or 32-byte hex seed
  contractAddress: string;
  // Oracle updater secret (64 hex characters): the contract checks its hash, not the wallet.
  updaterSecret: string;
  privateStateDir: string;
  privateStatePassword: string;
  syncCacheDir?: string;
  syncTimeoutMs: number;
  // Resync when the wallet has not received an indexer update for this long; 0 disables.
  staleResyncMs?: number;
};

export type MidnightTxResult = {
  txId: string;
  blockHeight: number;
};

export type MidnightOracleClient = {
  setMultipleValues(batch: [string, MidnightOracleValue][]): Promise<MidnightTxResult>;
};

// common-types.ts: WalletKeys. Wallet SDK 2 starts its wallets from seeds, not key objects: each ledger
// version derives its own keys from the same seed, which lets the wallet read the chain across the fork.
type WalletKeys = {
  seeds: WalletSeeds;
  // Ledger 9 keys of the same seeds, for the public keys the contract providers hand out.
  shieldedSecretKeys: ZswapSecretKeys;
  unshieldedKeystore: UnshieldedKeystore;
};

// api.ts: SerializedWalletState (without `appliedId`, only used there for the chain-reset check)
type SerializedWalletState = {
  shielded: string;
  unshielded: string;
  dust: string;
};

async function loadSdk() {
  const [
    ledger,
    compactJs,
    contracts,
    proofProvider,
    publicDataProvider,
    privateStateProvider,
    zkConfigProvider,
    midnightTypes,
    midnightUtils,
    facade,
    shielded,
    unshielded,
    dust,
    hd,
    abstractions,
    protocol,
    compactRuntime,
    oracle,
  ] = await Promise.all([
    importEsm<typeof import('@midnightntwrk/ledger-v9')>('@midnightntwrk/ledger-v9'),
    importEsm<typeof import('@midnight-ntwrk/compact-js')>('@midnight-ntwrk/compact-js'),
    importEsm<typeof import('@midnight-ntwrk/midnight-js-contracts')>(
      '@midnight-ntwrk/midnight-js-contracts',
    ),
    importEsm<typeof import('@midnight-ntwrk/midnight-js-http-client-proof-provider')>(
      '@midnight-ntwrk/midnight-js-http-client-proof-provider',
    ),
    importEsm<typeof import('@midnight-ntwrk/midnight-js-indexer-public-data-provider')>(
      '@midnight-ntwrk/midnight-js-indexer-public-data-provider',
    ),
    importEsm<typeof import('@midnight-ntwrk/midnight-js-level-private-state-provider')>(
      '@midnight-ntwrk/midnight-js-level-private-state-provider',
    ),
    importEsm<typeof import('@midnight-ntwrk/midnight-js-node-zk-config-provider')>(
      '@midnight-ntwrk/midnight-js-node-zk-config-provider',
    ),
    importEsm<typeof import('@midnight-ntwrk/midnight-js-types')>(
      '@midnight-ntwrk/midnight-js-types',
    ),
    importEsm<typeof import('@midnight-ntwrk/midnight-js-utils')>(
      '@midnight-ntwrk/midnight-js-utils',
    ),
    importEsm<typeof import('@midnight-ntwrk/wallet-sdk-facade')>(
      '@midnight-ntwrk/wallet-sdk-facade',
    ),
    importEsm<typeof import('@midnight-ntwrk/wallet-sdk-shielded')>(
      '@midnight-ntwrk/wallet-sdk-shielded',
    ),
    importEsm<typeof import('@midnight-ntwrk/wallet-sdk-unshielded-wallet')>(
      '@midnight-ntwrk/wallet-sdk-unshielded-wallet',
    ),
    importEsm<typeof import('@midnight-ntwrk/wallet-sdk-dust-wallet')>(
      '@midnight-ntwrk/wallet-sdk-dust-wallet',
    ),
    importEsm<typeof import('@midnight-ntwrk/wallet-sdk-hd')>('@midnight-ntwrk/wallet-sdk-hd'),
    importEsm<typeof import('@midnight-ntwrk/wallet-sdk-abstractions')>(
      '@midnight-ntwrk/wallet-sdk-abstractions',
    ),
    importEsm<typeof import('@midnight-ntwrk/midnight-js-protocol')>(
      '@midnight-ntwrk/midnight-js-protocol',
    ),
    importEsm<typeof import('@midnight-ntwrk/compact-runtime')>('@midnight-ntwrk/compact-runtime'),
    importEsm<typeof OracleContract>(
      pathToFileURL(path.join(MIDNIGHT_ORACLE_ARTIFACTS, 'contract', 'index.js')).href,
    ).catch((err: unknown) => {
      // The generated contract checks the runtime it was compiled for when it is loaded.
      throw new Error(
        `Could not load the oracle contract from ${MIDNIGHT_ORACLE_ARTIFACTS}: ${String(err)}. ` +
          'The feeder runs ledger 9 (compact-runtime 0.21.0): copy in contract/src/managed/oracle of ' +
          'the deployed contract, compiled with Compact toolchain 0.36.0.',
      );
    }),
  ]);

  return {
    ledger,
    compactJs,
    contracts,
    proofProvider,
    publicDataProvider,
    privateStateProvider,
    zkConfigProvider,
    midnightTypes,
    midnightUtils,
    facade,
    shielded,
    unshielded,
    dust,
    hd,
    abstractions,
    protocol,
    compactRuntime,
    oracle,
  };
}

type Sdk = Awaited<ReturnType<typeof loadSdk>>;

// cli.ts: `bip39.mnemonicToSeedSync(mnemonic)`, or a raw hex seed as for GENESIS_MINT_WALLET_SEED
function toSeedBytes(seed: string): Uint8Array {
  const trimmed = seed.trim();
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, 'hex');
  }
  if (!bip39.validateMnemonic(trimmed)) {
    throw new Error('Midnight seed is neither a valid BIP-39 mnemonic nor a 32-byte hex seed');
  }
  return bip39.mnemonicToSeedSync(trimmed);
}

function parseUpdaterSecret(value: string): Uint8Array {
  const hex = value.trim().replace(/^0x/i, '');
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error('MIDNIGHT_UPDATER_SECRET must be 64 hex characters (32 bytes)');
  }
  return Uint8Array.from(Buffer.from(hex, 'hex'));
}

const toHex = (bytes: Uint8Array) => Buffer.from(bytes).toString('hex');

// Checks, before the long wallet sync, that the contract is the secret-authorized oracle and that
// MIDNIGHT_UPDATER_SECRET is its updater; otherwise every write would be rejected after hours of sync.
async function checkUpdaterSecret(
  sdk: Sdk,
  config: MidnightOracleConfig,
  secret: Uint8Array,
): Promise<void> {
  const publicData = sdk.publicDataProvider.indexerPublicDataProvider({
    queryURL: config.indexerUrl,
    subscriptionURL: config.indexerWsUrl,
  });
  const read = await publicData.queryContractState(config.contractAddress as any);
  if (read == null) {
    throw new Error(`There is no contract at MIDNIGHT_CONTRACT ${config.contractAddress}`);
  }
  const era = await sdk.protocol.loadLedgerEra(read.contractState.era);
  const encoded = era.extractState(read.contractState.serialize());
  let ledger: ReturnType<typeof sdk.oracle.ledger>;
  try {
    ledger = sdk.oracle.ledger(sdk.compactRuntime.StateValue.decode(encoded as any));
  } catch (err: unknown) {
    throw new Error(
      `The contract at ${config.contractAddress} is not the oracle these artifacts were built for ` +
        `(${String(err)}). Contracts deployed before the updater secret (ownPublicKey() check) are ` +
        'retired: deploy the current oracle and set MIDNIGHT_CONTRACT to it.',
    );
  }
  const expected = sdk.oracle.pureCircuits.updater_commitment_of(secret);
  if (toHex(ledger.updater_commitment) !== toHex(expected)) {
    throw new Error(
      `MIDNIGHT_UPDATER_SECRET is not the updater of ${config.contractAddress}: its commitment is ` +
        `${toHex(expected)}, the contract's is ${toHex(ledger.updater_commitment)}`,
    );
  }
  console.log('MIDNIGHT_UPDATER_SECRET matches the oracle updater');
}

// cli.ts: deriveAllKeys. Same tree positions as before (account 0, address index 0; Zswap,
// NightExternal and Dust roles), so the wallet and its DUST are unchanged.
function deriveKeys(sdk: Sdk, masterSeed: Uint8Array, networkId: string): WalletKeys {
  const seeds = sdk.hd.WalletSeeds.fromMasterSeed(masterSeed);
  return {
    seeds,
    shieldedSecretKeys: sdk.ledger.ZswapSecretKeys.fromSeed(seeds.shielded),
    unshieldedKeystore: sdk.unshielded.createKeystore(
      { kind: 'schnorr', secret: seeds.unshielded },
      networkId,
    ),
  };
}

// api.ts: walletConfiguration + initWallet
async function initWallet(
  sdk: Sdk,
  config: MidnightOracleConfig,
  keys: WalletKeys,
  serialized?: SerializedWalletState,
): Promise<WalletFacade> {
  const { seeds } = keys;
  const wallet = await sdk.facade.WalletFacade.init({
    configuration: {
      networkId: config.networkId,
      // `forks` is left to the facade's default (ledger 9 from protocol version 2000000). Mainnet and
      // preprod report 1.x versions on their ledger 8 history and 2.x after the fork.
      costParameters: { feeBlocksMargin: 5 },
      relayURL: new URL(config.nodeUrl),
      provingServerUrl: new URL(config.proofServerUrl),
      indexerClientConnection: {
        indexerHttpUrl: config.indexerUrl,
        indexerWsUrl: config.indexerWsUrl,
      },
      txHistoryStorage: new sdk.abstractions.NoOpTransactionHistoryStorage(),
      // A fresh wallet replays the chain's whole shielded and DUST history. The SDK defaults apply it
      // in tiny throttled batches that exhaust the heap on a network with real history.
      batchUpdates: { size: 300_000, timeout: 100, spacing: 0 },
    },
    shielded: (c) =>
      serialized === undefined
        ? sdk.shielded.ShieldedWallet(c).startWithSeed(seeds.shielded)
        : sdk.shielded.ShieldedWallet(c).restore(serialized.shielded),
    unshielded: (c) =>
      serialized === undefined
        ? sdk.unshielded
            .UnshieldedWallet(c)
            .startWithPublicKey(sdk.unshielded.PublicKey.fromKeyStore(keys.unshieldedKeystore))
        : sdk.unshielded.UnshieldedWallet(c).restore(serialized.unshielded),
    dust: (c) =>
      serialized === undefined
        ? sdk.dust.DustWallet(c).startWithSeed(seeds.dust)
        : sdk.dust.DustWallet(c).restore(serialized.dust),
  });
  await wallet.start(seeds);
  return wallet;
}

// api.ts: dustBalance
function dustBalance(state: FacadeState): bigint {
  try {
    return state.dust.balance(new Date());
  } catch {
    return 0n; // throws while the DUST channel is still catching up
  }
}

// api.ts: channelProgress
function channelProgress(progress: {
  appliedIndex: bigint;
  highestRelevantWalletIndex: bigint;
  isStrictlyComplete: () => boolean;
}): string {
  if (progress.isStrictlyComplete()) {
    return 'synced';
  }
  const { appliedIndex: applied, highestRelevantWalletIndex: target } = progress;
  // The target is only known once the first progress update arrives from the indexer.
  if (target <= 0n) {
    return `${applied}/? `.trim();
  }
  const percent = Number((applied * 1000n) / target) / 10;
  return `${applied}/${target} (${percent.toFixed(1)}%)`;
}

// api.ts: syncSummary
function syncSummary(state: FacadeState): string {
  const unshielded = state.unshielded.progress.isStrictlyComplete()
    ? 'synced'
    : `applied ${state.unshielded.progress.appliedId}`;
  return (
    `unshielded=${unshielded}, shielded=${channelProgress(state.shielded.progress)}, ` +
    `dust=${channelProgress(state.dust.progress)}, dustBalance=${dustBalance(state)}`
  );
}

// api.ts: waitForSync + logSyncProgress (also waits for DUST, and gives up after `timeoutMs`)
async function waitForSync(wallet: WalletFacade, timeoutMs: number): Promise<FacadeState> {
  return Rx.firstValueFrom(
    wallet.state().pipe(
      Rx.throttleTime(10_000, undefined, { leading: true, trailing: true }),
      Rx.tap((state) => {
        if (!state.isSynced) {
          console.log(`Waiting for funds. ${syncSummary(state)}`);
        }
      }),
      Rx.filter((state) => state.isSynced),
      Rx.timeout(timeoutMs),
    ),
  );
}

// The wallet SDK opens one indexer subscription per channel (shielded, unshielded, DUST) with
// `shouldRetry: () => false`, and runs each in a background fiber. When the indexer closes a socket
// (Blockfrost does this on long-lived connections), that channel's fiber dies and the channel stays
// frozen at its last applied state; nothing is rethrown to the caller. The socket wrapper below
// reports those closes, and the wallet is rebuilt from its own serialized state, so it resumes
// where it stopped rather than replaying the chain.
const indexerSocketDrops = new Rx.Subject<string>();
let indexerWsOrigin: string | undefined;

const redact = (url: string) => url.replace(/(project_id=)[^&]+/i, '$1***');

class IndexerAwareWebSocket extends WebSocket {
  constructor(address: any, protocols?: any, options?: any) {
    super(address, protocols, options);
    const url = String(address);
    this.on('error', (err) => console.error(`[ws] error ${redact(url)}: ${err.message}`));
    this.on('close', (code, reason) => {
      // 1000 is a normal closure, which is also what `wallet.stop()` sends.
      if (code === 1000) {
        return;
      }
      console.error(`[ws] close ${redact(url)} code=${code} reason=${reason.toString() || '-'}`);
      if (indexerWsOrigin && url.startsWith(indexerWsOrigin)) {
        indexerSocketDrops.next(url);
      }
    });
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The wallet SDK prints the raw error with Effect's Console (the global console) whenever a sync
// subscription ends: one multi-line stack per wallet part, three per dropped connection, usually with
// nothing but `[object Object]` as the message. The background resync handles those, so each becomes
// one line. Sync errors with a real message (e.g. an indexer rejecting the address) keep it.
let quietSyncErrorsInstalled = false;
function quietWalletSyncErrors() {
  if (quietSyncErrorsInstalled) {
    return;
  }
  quietSyncErrorsInstalled = true;
  const original = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const [first] = args;
    if (args.length !== 1 || !(first instanceof Error) || (first as any)._tag !== 'Wallet.Sync') {
      original(...args);
      return;
    }
    const stack = first.stack ?? '';
    const part = stack.includes('wallet-sdk-dust-wallet')
      ? 'DUST'
      : stack.includes('wallet-sdk-shielded')
        ? 'shielded'
        : stack.includes('wallet-sdk-unshielded-wallet')
          ? 'unshielded'
          : 'wallet';
    const message =
      first.message && first.message !== '[object Object]'
        ? first.message
        : 'indexer connection lost';
    original(`Midnight wallet sync stopped (${part}): ${message}`);
  };
}

async function serializeWallet(wallet: WalletFacade): Promise<SerializedWalletState> {
  return {
    shielded: await wallet.shielded.serializeState(),
    unshielded: await wallet.unshielded.serializeState(),
    dust: await wallet.dust.serializeState(),
  };
}

// Stops the wallet and starts a new one from where it got to.
async function restartWallet(
  sdk: Sdk,
  config: MidnightOracleConfig,
  keys: WalletKeys,
  wallet: WalletFacade,
): Promise<WalletFacade> {
  const serialized = await serializeWallet(wallet);
  await wallet.stop().catch(() => undefined);
  return initWallet(sdk, config, keys, serialized);
}

// How often a long sync writes its progress to the sync cache.
const SYNC_PROGRESS_SAVE_MS = 5 * 60_000;

// waitForSync, but rebuilds the wallet whenever an indexer socket drops before it is synced. With
// `save`, the progress is also written to the sync cache every few minutes and when the sync fails
// or times out, so a restart resumes from there instead of replaying the chain again.
async function syncWallet(
  sdk: Sdk,
  config: MidnightOracleConfig,
  keys: WalletKeys,
  wallet: WalletFacade,
  onWallet?: (wallet: WalletFacade) => void,
  timeoutMs: number = config.syncTimeoutMs,
  save?: (wallet: WalletFacade) => Promise<void>,
): Promise<WalletFacade> {
  const deadline = Date.now() + timeoutMs;
  let restarts = 0;
  let saving: Promise<void> | undefined;
  const saveProgress = (why: string) => {
    if (!save || saving) {
      return saving;
    }
    const current = wallet;
    saving = save(current)
      .then(() => console.log(`Saved Midnight wallet sync progress (${why})`))
      .catch((err: unknown) =>
        console.error(
          'Failed to save Midnight wallet sync progress:',
          err instanceof Error ? err.message : String(err),
        ),
      )
      .finally(() => {
        saving = undefined;
      });
    return saving;
  };
  const timer = save
    ? setInterval(() => void saveProgress('periodic'), SYNC_PROGRESS_SAVE_MS)
    : undefined;

  try {
    for (;;) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        throw new Error(`Midnight wallet did not sync within ${timeoutMs / 1000}s`);
      }
      const outcome = await Promise.race([
        waitForSync(wallet, remaining).then(() => 'synced' as const),
        Rx.firstValueFrom(indexerSocketDrops).then(() => 'dropped' as const),
      ]);
      if (outcome === 'synced') {
        return wallet;
      }
      restarts++;
      const backoff = Math.min(60_000, 2_000 * 2 ** Math.min(restarts, 5));
      console.warn(`Indexer connection dropped, resuming wallet sync in ${backoff / 1000}s`);
      await sleep(backoff);
      await saving;
      wallet = await restartWallet(sdk, config, keys, wallet);
      onWallet?.(wallet);
    }
  } catch (err: unknown) {
    await saving;
    await saveProgress('sync stopped');
    throw err;
  } finally {
    clearInterval(timer);
  }
}

// Keeps a long-running wallet in sync. The wallet's indexer subscriptions die silently when the
// host sleeps or the network drops, and the SDK never reconnects them, so a wallet can sit on stale
// state for days and then try to spend DUST it no longer has. A watchdog ticks every
// `watchdogMs` and runs `resync` when:
//  - something called `flag` (an indexer socket closed abnormally),
//  - its own timer fired late, i.e. the process was suspended (laptop sleep, paused container),
//  - `noteUpdate` was not called for `staleResyncMs` (0 disables this check).
// Resyncs, saves and transactions share one lock, so the wallet is never swapped mid-transaction,
// and a transaction first resyncs if needed and then runs `catchUp`. A failed resync keeps its
// reason, so the next tick or transaction tries again.
export function createSyncSupervisor(options: {
  resync: (reason: string) => Promise<void>;
  catchUp: () => Promise<void>;
  save: () => Promise<void>;
  staleResyncMs: number;
  watchdogMs?: number;
  saveEveryMs?: number;
}) {
  const watchdogMs = options.watchdogMs ?? 30_000;
  const saveEveryMs = options.saveEveryMs ?? 10 * 60_000;
  // A timer due every `watchdogMs` that fires this late means the process was frozen.
  const suspendGapMs = 3 * watchdogMs;

  let lock: Promise<unknown> = Promise.resolve();
  const exclusive = <T>(run: () => Promise<T>): Promise<T> => {
    const result = lock.then(run, run);
    lock = result.catch(() => undefined);
    return result;
  };

  let flagged: string | undefined;
  let lastUpdateAt = Date.now();
  let lastTickAt = Date.now();
  let lastSaveAt = Date.now();

  const pendingReason = (): string | undefined => {
    if (flagged) {
      return flagged;
    }
    // Covers a transaction that starts right after wake-up, before the watchdog has ticked.
    const overdue = Date.now() - lastTickAt;
    if (overdue > suspendGapMs) {
      return `process was suspended for about ${Math.round(overdue / 1000)}s`;
    }
    const silent = Date.now() - lastUpdateAt;
    if (options.staleResyncMs > 0 && silent > options.staleResyncMs) {
      return `no wallet updates for ${Math.round(silent / 1000)}s`;
    }
    return undefined;
  };

  // Runs under the lock.
  const resyncIfNeeded = async () => {
    const reason = pendingReason();
    if (!reason) {
      return;
    }
    flagged = undefined;
    try {
      await options.resync(reason);
      flagged = undefined; // a drop during the resync was handled by it
      lastUpdateAt = Date.now();
    } catch (err: unknown) {
      flagged = `previous resync failed (${reason})`;
      throw err;
    }
  };

  let busy = false;
  const timer = setInterval(() => {
    // Measured outside the lock, so waiting behind a long transaction is not mistaken for sleep.
    const now = Date.now();
    const gap = now - lastTickAt;
    lastTickAt = now;
    if (gap > suspendGapMs) {
      flagged ??= `process was suspended for about ${Math.round(gap / 1000)}s`;
    }
    if (busy) {
      return;
    }
    busy = true;
    void exclusive(async () => {
      await resyncIfNeeded();
      if (Date.now() - lastSaveAt > saveEveryMs) {
        lastSaveAt = Date.now();
        await options.save();
      }
    })
      .catch((err: unknown) => console.error('Midnight wallet resync failed, will retry:', err))
      .finally(() => {
        busy = false;
      });
  }, watchdogMs);

  return {
    flag(reason: string) {
      flagged ??= reason;
    },
    noteUpdate() {
      lastUpdateAt = Date.now();
    },
    transaction<T>(run: () => Promise<T>): Promise<T> {
      return exclusive(async () => {
        await resyncIfNeeded();
        await options.catchUp();
        flagged = undefined;
        const result = await run();
        lastSaveAt = Date.now(); // the transaction saves the wallet itself
        return result;
      });
    },
    stop() {
      clearInterval(timer);
    },
  };
}

// api.ts: buildWalletAndWaitForFunds (restore from the sync cache, else build from scratch)
// Only an unreadable cache falls back to a sync from scratch. A restored wallet that then fails to
// sync (e.g. times out) keeps its saved progress, so the next start resumes from it.
async function buildWallet(
  sdk: Sdk,
  config: MidnightOracleConfig,
  keys: WalletKeys,
  cacheFile?: string,
  save?: (wallet: WalletFacade) => Promise<void>,
): Promise<WalletFacade> {
  let wallet: WalletFacade | undefined;
  if (cacheFile && fs.existsSync(cacheFile)) {
    try {
      console.log(`Restoring Midnight wallet state from ${cacheFile}`);
      const serialized = JSON.parse(fs.readFileSync(cacheFile, 'utf-8')) as SerializedWalletState;
      wallet = await initWallet(sdk, config, keys, serialized);
    } catch (err: unknown) {
      console.error('Could not restore Midnight wallet state, syncing from scratch:', err);
      wallet = undefined;
    }
  }

  wallet ??= await initWallet(sdk, config, keys);
  return syncWallet(sdk, config, keys, wallet, undefined, config.syncTimeoutMs, save);
}

export async function connectMidnightOracle(
  config: MidnightOracleConfig,
): Promise<MidnightOracleClient> {
  for (const [name, value] of Object.entries({
    MIDNIGHT_INDEXER_URL: config.indexerUrl,
    MIDNIGHT_INDEXER_WS_URL: config.indexerWsUrl,
    MIDNIGHT_NODE_URL: config.nodeUrl,
    MIDNIGHT_CONTRACT: config.contractAddress,
    MIDNIGHT_SEED: config.seed,
    MIDNIGHT_UPDATER_SECRET: config.updaterSecret,
  })) {
    if (!value) {
      throw new Error(`${name} is not set`);
    }
  }
  // api.ts: the indexer client subscribes over websockets through apollo, which expects `ws`.
  (globalThis as any).WebSocket = IndexerAwareWebSocket;
  quietWalletSyncErrors();
  indexerWsOrigin = new URL(config.indexerWsUrl).origin.replace(/^http/, 'ws');

  const updaterSecret = parseUpdaterSecret(config.updaterSecret);
  const sdk = await loadSdk();
  await checkUpdaterSecret(sdk, config, updaterSecret);
  const keys = deriveKeys(sdk, toSeedBytes(config.seed), config.networkId);
  const address = String(keys.unshieldedKeystore.getBech32Address());
  console.log(`Midnight wallet address: ${address}`);

  // cli.ts: cacheFilename. Scoped by network and wallet, so a snapshot from one chain or seed is
  // never restored onto another.
  const cacheFile = config.syncCacheDir
    ? path.join(config.syncCacheDir, `wallet-${config.networkId}-${address.slice(-12)}.json`)
    : undefined;

  // api.ts: saveState
  const saveState = async (w: WalletFacade) => {
    if (!cacheFile) {
      return;
    }
    const serialized = await serializeWallet(w);
    await fs.promises.mkdir(path.dirname(cacheFile), { recursive: true });
    await fs.promises.writeFile(cacheFile, JSON.stringify(serialized));
  };

  // `let`: the providers below always use the current wallet, which is replaced after a drop.
  let wallet = await buildWallet(sdk, config, keys, cacheFile, saveState);
  await saveState(wallet).catch((err) =>
    console.error('Failed to save Midnight wallet state:', err),
  );

  // Background sync supervisor (see createSyncSupervisor). Every new wallet is watched for
  // updates, so a silent one is noticed.
  let updates: Rx.Subscription | undefined;
  const useWallet = (next: WalletFacade) => {
    wallet = next;
    updates?.unsubscribe();
    supervisor.noteUpdate();
    updates = next.state().subscribe({
      next: () => supervisor.noteUpdate(),
      error: () => undefined, // reported through the socket wrapper
    });
  };

  const RESYNC_TIMEOUT_MS = 15 * 60_000;
  const supervisor = createSyncSupervisor({
    staleResyncMs: config.staleResyncMs ?? 15 * 60_000,
    // Resume the wallet from its own serialized state: seconds, no replay of the chain.
    resync: async (reason) => {
      console.warn(`Resyncing Midnight wallet: ${reason}`);
      const started = Date.now();
      let serialized: SerializedWalletState | undefined;
      try {
        serialized = await serializeWallet(wallet);
      } catch (err: unknown) {
        console.error('Could not serialize the running wallet, using the sync cache:', err);
        serialized =
          cacheFile && fs.existsSync(cacheFile)
            ? (JSON.parse(fs.readFileSync(cacheFile, 'utf-8')) as SerializedWalletState)
            : undefined;
      }
      await wallet.stop().catch(() => undefined);
      useWallet(await initWallet(sdk, config, keys, serialized));
      useWallet(await syncWallet(sdk, config, keys, wallet, useWallet, RESYNC_TIMEOUT_MS));
      await saveState(wallet).catch((err) =>
        console.error('Failed to save Midnight wallet state:', err),
      );
      const synced = await Rx.firstValueFrom(wallet.state());
      console.log(
        `Midnight wallet resynced in ${((Date.now() - started) / 1000).toFixed(1)}s. ${syncSummary(synced)}`,
      );
    },
    // Before a transaction: make sure every channel has caught up (returns at once if it has).
    catchUp: async () => {
      useWallet(await syncWallet(sdk, config, keys, wallet, useWallet, RESYNC_TIMEOUT_MS));
    },
    // Keep the sync cache fresh, so a restart resumes from minutes ago rather than the last tx.
    save: () => saveState(wallet),
  });
  indexerSocketDrops.subscribe(() => supervisor.flag('indexer connection dropped'));
  useWallet(wallet);

  const state = await Rx.firstValueFrom(wallet.state());
  const dust = dustBalance(state);
  console.log(`Midnight wallet synced, DUST balance: ${dust}`);
  if (dust === 0n) {
    console.error('Midnight wallet has no DUST, oracle updates cannot pay fees');
  }

  // Each wallet step logs its duration and fails after a timeout, so a stuck transaction shows
  // where it stopped and the caller's retry logic takes over instead of waiting forever.
  const step = async <T>(name: string, timeoutMs: number, run: () => Promise<T>): Promise<T> => {
    const started = Date.now();
    console.log(`[tx] ${name}...`);
    let timer: NodeJS.Timeout | undefined;
    try {
      const result = await Promise.race([
        run(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error(`${name} timed out after ${timeoutMs / 1000}s`)),
            timeoutMs,
          );
        }),
      ]);
      console.log(`[tx] ${name} done in ${((Date.now() - started) / 1000).toFixed(1)}s`);
      return result;
    } finally {
      clearTimeout(timer);
    }
  };

  // api.ts: createWalletAndMidnightProvider. Midnight.js 5 hands transactions over as era-tagged
  // handles and the wallet facade keeps handles of its own; the two meet as bytes. Both providers serve
  // ledger 9 only, the only ledger the networks accept. The facade signs with the seeds it was started
  // from, so balancing takes no secret keys. Fee balancing is the SDK's own again: wallet SDK 2 fixed
  // the DUST fee loop (midnight-wallet#741) that this file used to work around.
  const ttlMs = 60 * 60 * 1000; // ttlOneHour
  const walletProvider = sdk.midnightTypes.createLedger9WalletProvider({
    getCoinPublicKey: () => keys.shieldedSecretKeys.coinPublicKey,
    getEncryptionPublicKey: () => keys.shieldedSecretKeys.encryptionPublicKey,
    async balanceTx(tx, ttl) {
      console.log(
        `[tx] DUST available for fees: ${dustBalance(await Rx.firstValueFrom(wallet.state()))}`,
      );
      const unbound = wallet.adoptTransaction(tx.serialize(), 'Unbound');
      const recipe = await step('balancing fees', 5 * 60_000, () =>
        wallet.balanceUnboundTransaction(unbound, { ttl: ttl ?? new Date(Date.now() + ttlMs) }),
      );
      return step('proving fee payment', 10 * 60_000, () => wallet.finalizeRecipe(recipe));
    },
  });
  const midnightProvider = sdk.midnightTypes.createLedger9MidnightProvider((tx) =>
    step('submitting and waiting for finalization', 10 * 60_000, () =>
      wallet.submitTransaction(wallet.adoptTransaction(tx.serialize(), 'Finalized')),
    ),
  );

  // api.ts: configureProviders. Default ('require') integrity mode: Compact 0.36 writes a manifest
  // next to the keys, and every key and ZKIR is checked against it before use.
  const zkConfigProvider = new sdk.zkConfigProvider.NodeZkConfigProvider(
    MIDNIGHT_ORACLE_ARTIFACTS,
  );
  const providers = sdk.midnightUtils.createMidnightProviders({
    privateStateProvider: sdk.privateStateProvider.levelPrivateStateProvider({
      midnightDbName: config.privateStateDir,
      privateStateStoreName: 'oracle-private-state',
      privateStoragePasswordProvider: () => config.privateStatePassword,
      accountId: 'oracle-feeder',
    }),
    publicDataProvider: sdk.publicDataProvider.indexerPublicDataProvider({
      queryURL: config.indexerUrl,
      subscriptionURL: config.indexerWsUrl,
    }),
    zkConfigProvider,
    proofProvider: sdk.proofProvider.httpClientProofProvider({
      url: config.proofServerUrl,
      zkConfigProvider,
    }),
    walletProvider,
    midnightProvider,
    config: { networkId: config.networkId, ttlSeconds: ttlMs / 1000 },
  });

  // api.ts: compiledOracleContract
  const { CompiledContract } = sdk.compactJs;
  // The contract checks the hash of this secret, so only the holder of the secret can write. It is
  // handed to the proof through the `updater_secret` witness and never disclosed or stored.
  const witnesses: OracleContract.Witnesses<{}> = {
    updater_secret: ({ privateState }) => [privateState, updaterSecret],
  };
  const compiledContract = CompiledContract.make('Oracle', sdk.oracle.Contract).pipe(
    CompiledContract.withWitnesses(witnesses as any),
    CompiledContract.withCompiledFileAssets(MIDNIGHT_ORACLE_ARTIFACTS),
  );

  // api.ts: joinProviders. findDeployedContract refuses a contract that has no verifier key for any
  // circuit of the build. The committee keeps the key of set_max_clock_ahead off the chain except while
  // it changes the clock limit, so that circuit alone is hidden from the check; every other circuit
  // must still be on chain with the same key. The feeder never calls it.
  const joinZkConfigProvider = new Proxy(zkConfigProvider, {
    get(target, prop) {
      if (prop === 'getVerifierKeys') {
        return (circuitIds: string[]) =>
          target.getVerifierKeys(
            circuitIds.filter((id) => !MIDNIGHT_WINDOW_CIRCUITS.includes(id)) as any,
          );
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });

  // api.ts: joinContract
  const contract = await sdk.contracts.findDeployedContract(
    { ...providers, zkConfigProvider: joinZkConfigProvider } as any,
    {
      contractAddress: config.contractAddress,
      compiledContract: compiledContract as any,
      privateStateId: PRIVATE_STATE_ID,
      initialPrivateState: {},
    },
  );
  console.log(`Joined Midnight oracle contract at ${config.contractAddress}`);

  return {
    // api.ts: setMultipleValues, then saveState so a restart resumes from the latest sync point
    setMultipleValues(batch) {
      if (batch.length !== MIDNIGHT_BATCH_SIZE) {
        throw new Error(`Midnight batch must have exactly ${MIDNIGHT_BATCH_SIZE} entries`);
      }
      return supervisor.transaction(async () => {
        console.log('[tx] proving set_multiple_values...');
        // The contract rejects the write if this clock (Unix seconds) is further ahead of the block time
        // than its clock limit (max_clock_ahead_s), or if any timestamp is after it.
        const nowS = BigInt(Math.floor(Date.now() / 1000));
        const finalized = await (contract.callTx as any).set_multiple_values(batch, nowS);
        try {
          await saveState(wallet);
        } catch (err: unknown) {
          console.error('Failed to save Midnight wallet state:', err);
        }
        return {
          txId: String(finalized.public.txId),
          blockHeight: Number(finalized.public.blockHeight),
        };
      });
    },
  };
}
