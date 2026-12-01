import os from 'os';
import path from 'path';
import dotenv from 'dotenv';
import { TransactionBuilder } from '@btc-vision/transaction';
import { GqlParams } from './validation';

dotenv.config();

let assetsToParse = '';
let useGql = false;
let useLumina = false;

const assetSources = ['ASSETS', 'GQL_ASSETS', 'LUMINA_ASSETS'].filter((name) => process.env[name]);

if (assetSources.length !== 1) {
  console.error('Use exactly one of the ASSETS, GQL_ASSETS or LUMINA_ASSETS env variables');
  process.exit(1);
} else if (process.env.GQL_ASSETS) {
  assetsToParse = process.env.GQL_ASSETS;
  useGql = true;
} else if (process.env.LUMINA_ASSETS) {
  assetsToParse = process.env.LUMINA_ASSETS;
  useLumina = true;
} else {
  assetsToParse = process.env.ASSETS || '';
}

const assets = assetsToParse.split(';').map((str) => {
  let network = '';
  let address = '';
  let luminaKey = '';
  let symbol: string;
  let entries: string[];

  if (useLumina) {
    // LUMINA_ASSETS: <lumina key>§<symbol>[§<coingecko name>§<cmc name>§<allowed deviation>]
    [luminaKey, symbol, ...entries] = str.split('§').map((str) => str.trim());
    if (!luminaKey || !symbol) {
      console.error(`Invalid LUMINA_ASSETS entry "${str}", expected <lumina key>§<symbol>`);
      process.exit(1);
    }
  } else {
    [network, address, symbol, ...entries] = str
      .replace('-ibc-', '-ibc/')
      .split('§')
      .map((str) => str.trim());
    address = address.replace('ibc/', 'ibc-');
  }

  const currAsset = {
    network,
    address,
    symbol,
    luminaKey,
    coingeckoName: '',
    cmcName: '',
    allowedDeviation: 0.0,
    gqlParams: { FeedSelection: [] } as GqlParams,
  };

  if (entries.length > 1) {
    [currAsset.coingeckoName, currAsset.cmcName] = entries;

    if (currAsset.coingeckoName || currAsset.cmcName) {
      const allowedDeviation = parseFloat(entries[2]);
      if (!isNaN(allowedDeviation)) {
        currAsset.allowedDeviation = allowedDeviation;
      }
    }
  }

  if (entries.length > 3) {
    const gqlQuery = entries[3];
    if (gqlQuery) {
      try {
        currAsset.gqlParams = GqlParams.parse(JSON.parse(gqlQuery));
      } catch (err: unknown) {
        console.error('Error while parsing GQL asset string: ', err);
      }
    }
  }

  return currAsset;
});

const conditionalPairs = process.env.CONDITIONAL_ASSETS?.split(';').map((str) => {
  const [asset0, asset1] = str.split('-').map((s) => parseInt(s, 10));
  return [asset0, asset1] as const;
});

function parseLuminaAddress(
  value: string | undefined,
  envName: string,
  contract: string,
): `0x${string}` {
  const address = (value || '').trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(address) || /^0x0{40}$/.test(address)) {
    console.error(`${envName} must be set to the ${contract} address on DIA Lasernet`);
    process.exit(1);
  }
  return address as `0x${string}`;
}

// OracleIntentRegistry on DIA Lasernet mainnet.
const DEFAULT_INTENT_REGISTRY = '0x5612599CF48032d7428399d5Fcb99eDcc75c06A7' as const;

const luminaSource = (process.env.LUMINA_SOURCE || 'intents').trim().toLowerCase();
if (luminaSource !== 'intents' && luminaSource !== 'metacontract') {
  console.error(`LUMINA_SOURCE must be "intents" or "metacontract", not "${luminaSource}"`);
  process.exit(1);
}

// Decimals of the values written on chain (all DIA oracle contracts here use 8). Lumina's 18-decimal
// values and the DIA API's float prices are both truncated to this many places.
const oracleDecimals = Number(process.env.ORACLE_DECIMALS || '8');
if (!Number.isInteger(oracleDecimals) || oracleDecimals < 0 || oracleDecimals > 18) {
  console.error(
    `ORACLE_DECIMALS must be a whole number from 0 to 18, not "${process.env.ORACLE_DECIMALS}"`,
  );
  process.exit(1);
}

function parseBoolean(value: string | undefined, envName: string, fallback: boolean): boolean {
  const text = (value ?? '').trim().toLowerCase();
  if (!text) {
    return fallback;
  }
  if (['true', '1', 'yes', 'on'].includes(text)) {
    return true;
  }
  if (['false', '0', 'no', 'off'].includes(text)) {
    return false;
  }
  console.error(`${envName} must be "true" or "false", not "${value}"`);
  process.exit(1);
}

function parseDataAgeTimeout(value: string | undefined): bigint {
  const text = (value ?? '').trim();
  if (!text) {
    return 3600n;
  }
  if (!/^\d+$/.test(text)) {
    console.error(`DATA_AGE_TIMEOUT_SECONDS must be a whole number of seconds, not "${value}"`);
    process.exit(1);
  }
  if (text === '0') {
    console.warn(
      'DATA_AGE_TIMEOUT_SECONDS=0: Lumina prices of any age are written with a fresh timestamp',
    );
  }
  return BigInt(text);
}

export enum ChainName {
  Kadena = 'kadena',
  Soroban = 'soroban',
  Alephium = 'alephium',
  Stacks = 'stacks',
  Opnet = 'opnet',
  Midnight = 'midnight',
}

export default {
  soroban: {
    rpcUrl: process.env.SOROBAN_BLOCKCHAIN_NODE || 'https://soroban-testnet.stellar.org:443',
    secretKey: process.env.SOROBAN_PRIVATE_KEY || '',
    contractId: process.env.SOROBAN_DEPLOYED_CONTRACT || '',
    maxRetryAttempts: 3,
    lifetimeInterval: 30 * 60 * 1000, // 30m
  },
  kadena: {
    rpcUrl: process.env.KADENA_RPC_URL || 'https://api.testnet.chainweb.com',
    secretKey: process.env.KADENA_PRIVATE_KEY || '',
    publicKey: process.env.KADENA_PUBLIC_KEY || '',
    contract: process.env.KADENA_CONTRACT || 'free.dia-oracle',
    networkId: process.env.KADENA_NETWORK_ID || 'testnet04',
    chainId: process.env.KADENA_CHAIN_ID || '0',
    maxAssetsPerTx: parseInt(process.env.KADENA_MAX_ASSETS_PER_TX || '10', 10),
    maxRetryAttempts: 3,
  },
  alephium: {
    rpcUrl: process.env.ALEPHIUM_RPC_URL || 'http://localhost:22973',
    secretKey: process.env.ALEPHIUM_PRIVATE_KEY || '',
    contract: process.env.ALEPHIUM_CONTRACT || '2AsrYbF4PhVtoinHawPzV8iqcwrj26SCE2ghNDkb5Cdm1',
    maxBatchSize: 10, // max number of prices to update in a single transaction
    maxRetryAttempts: 3,
  },
  stacks: {
    rpcUrl: process.env.STACKS_RPC_URL,
    backupRpcUrl: process.env.STACKS_BACKUP_RPC_URL,
    contractName: process.env.STACKS_CONTRACT_NAME || 'dia-oracle',
    secretKey:
      process.env.STACKS_PRIVATE_KEY ||
      '753b7cc01a1a2e86221266a154af739463fce51219d97e4f856cd7200c3bd2a601',
    contract: process.env.STACKS_CONTRACT || 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
    feeRate: BigInt(process.env.STACKS_FEE_RATE || '100'),
    maxBatchSize: 10,
    maxRetryAttempts: 3,
  },
  opnet: {
    rpcUrl: process.env.OPNET_RPC_URL || 'https://regtest.opnet.org',
    network: process.env.OPNET_NETWORK || '',
    backupRpcUrl: process.env.OPNET_BACKUP_RPC_URL,
    secretKey:
      process.env.OPNET_PRIVATE_KEY || 'cShTHPAqa5rX2p9GxN6QvwsFMnnhHLUx2WRE8ztNTWxqwBGWycH8',
    contract: process.env.OPNET_CONTRACT || 'bcrt1q39y3gw0zxaq0hgkr0x3m80tz504p5ta5l8j7y4',
    maxBatchSize: 10, // max number of prices to update in a single transaction
    maxRetryAttempts: 3,
    feeRate: parseInt(process.env.OPNET_FEE_RATE || '100', 10),
    priorityFee: BigInt(process.env.OPNET_PRIORITY_FEE || TransactionBuilder.MINIMUM_DUST),
  },
  midnight: {
    networkId: process.env.MIDNIGHT_NETWORK_ID || 'preprod',
    // No defaults: Midnight's own hosted endpoints were retired, and preprod and mainnet are served by
    // Blockfrost with a per-network project ID in the URL (see the README).
    indexerUrl: process.env.MIDNIGHT_INDEXER_URL || '',
    indexerWsUrl: process.env.MIDNIGHT_INDEXER_WS_URL || '',
    nodeUrl: process.env.MIDNIGHT_NODE_URL || '',
    proofServerUrl: process.env.MIDNIGHT_PROOF_SERVER_URL || 'http://127.0.0.1:6300',
    seed: process.env.MIDNIGHT_SEED || '',
    contractAddress: process.env.MIDNIGHT_CONTRACT || '',
    updaterSecret: process.env.MIDNIGHT_UPDATER_SECRET || '',
    privateStateDir:
      process.env.MIDNIGHT_PRIVATE_STATE_DIR || path.join(os.tmpdir(), 'midnight-level-db'),
    privateStatePassword:
      process.env.MIDNIGHT_PRIVATE_STATE_PASSWORD || 'Oracle-Private-State-Password-1!',
    syncCacheDir: process.env.MIDNIGHT_SYNC_CACHE_DIR || undefined,
    syncTimeoutMs: parseInt(process.env.MIDNIGHT_SYNC_TIMEOUT_SECONDS || '3600', 10) * 1000,
    // Resync when the wallet has not received an indexer update for this long; 0 disables.
    staleResyncMs: parseInt(process.env.MIDNIGHT_STALE_RESYNC_SECONDS || '900', 10) * 1000,
    maxRetryAttempts: 3,
    // Wait between retries: this, then twice this, ...
    retryDelayMs: parseInt(process.env.MIDNIGHT_RETRY_DELAY_SECONDS || '20', 10) * 1000,
    // Fill updates with other assets up to whole batches of 10 distinct ones, because the node rejects
    // batches of one or two assets (custom error 231, midnight-ledger#838). Set to "false" once fixed.
    fillBatches: parseBoolean(process.env.MIDNIGHT_FILL_BATCHES, 'MIDNIGHT_FILL_BATCHES', true),
  },

  chainName: (process.env.CHAIN_NAME as ChainName) || ChainName.Soroban,

  intervals: {
    frequency: parseInt(process.env.FREQUENCY_SECONDS || '120', 10) * 1000,
    mandatoryFrequency: parseInt(process.env.MANDATORY_FREQUENCY_SECONDS || '0', 10) * 1000,
  },

  api: {
    useGql,
    useLumina,
    assets,
    http: {
      url: 'https://api.diadata.org/v1/assetQuotation',
    },
    gql: {
      url: 'https://api.diadata.org/graphql/query',
      windowSize: parseInt(process.env.GQL_WINDOW_SIZE || '120', 10),
      methodology: process.env.GQL_METHODOLOGY || 'vwap',
    },
  },

  lumina: {
    rpcUrl: process.env.LUMINA_RPC_URL || 'https://rpc.diadata.org',
    backupRpcUrl: process.env.LUMINA_BACKUP_RPC_URL || undefined,
    // Where Lumina prices are read: the OracleIntentRegistry (default) or the DIAOracleV2 metacontract.
    source: luminaSource as 'intents' | 'metacontract',
    // OracleIntentRegistry on DIA Lasernet, and the intent type the attestors publish prices under.
    intentRegistryAddress:
      useLumina && luminaSource === 'intents'
        ? parseLuminaAddress(
            process.env.LUMINA_INTENT_REGISTRY_ADDRESS || DEFAULT_INTENT_REGISTRY,
            'LUMINA_INTENT_REGISTRY_ADDRESS',
            'OracleIntentRegistry',
          )
        : DEFAULT_INTENT_REGISTRY,
    intentType: process.env.LUMINA_INTENT_TYPE || 'OracleUpdate',
    // Only validated when the metacontract is the data source, so other setups need not set it.
    oracleV2Address:
      useLumina && luminaSource === 'metacontract'
        ? parseLuminaAddress(
            process.env.LUMINA_ORACLE_V2_ADDRESS,
            'LUMINA_ORACLE_V2_ADDRESS',
            'DIAOracleV2',
          )
        : ('0x0000000000000000000000000000000000000000' as const),
    // Lumina values older than this are skipped. Every write gets the time of the write as its
    // timestamp, so without this check a stalled Lumina price would keep being written as fresh.
    // Defaults to an hour (the validity window the Lumina attestors give their intents); 0 disables it.
    dataAgeTimeout: parseDataAgeTimeout(process.env.DATA_AGE_TIMEOUT_SECONDS),
    // Decimals of the Lumina prices. Intents carry the metacontract's value unchanged, so both use 18.
    decimals: parseInt(process.env.LUMINA_DECIMALS || '18', 10),
  },

  oracleDecimals,
  deviationPermille: parseInt(process.env.DEVIATION_PERMILLE || '10', 10),
  conditionalPairs: conditionalPairs || [],

  coingecko: {
    apiKey: process.env.COINGECKO_API_KEY || '',
    url: process.env.COINGECKO_API_URL || 'https://pro-api.coingecko.com',
  },
  cmc: {
    apiKey: process.env.CMC_API_KEY || '',
    url: process.env.CMC_API_URL || 'https://pro-api.coinmarketcap.com',
  },
};
