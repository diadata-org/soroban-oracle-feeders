import axios from 'axios';
import {
  AnchorMode,
  broadcastTransaction,
  uintCV,
  stringAsciiCV,
  makeContractCall,
  listCV,
  tupleCV,
  estimateContractFunctionCall,
  getAddressFromPrivateKey,
  TransactionVersion,
} from '@stacks/transactions';
import { StacksDevnet, StacksMainnet, StacksTestnet } from '@stacks/network';
import config, { ChainName } from '../config';
import { splitIntoFixedBatches, toFixedPoint } from '../utils';

let network: StacksMainnet;
let backupNetwork: StacksMainnet | undefined;

const setNetwork = (url?: string): StacksMainnet => {
  if (!url) return new StacksDevnet();
  if (url.includes('testnet')) return new StacksTestnet({ url });
  return new StacksMainnet({ url });
};

if (config.chainName === ChainName.Stacks) {
  init();
}

export function init() {
  network = setNetwork(config.stacks.rpcUrl);

  if (config.stacks.backupRpcUrl) {
    backupNetwork = setNetwork(config.stacks.backupRpcUrl);
  }
}

export async function updateOracle(keys: string[], prices: number[]) {
  const date = Date.now();

  // Split keys and prices into batches
  const keyBatches = splitIntoFixedBatches(keys, config.stacks.maxBatchSize);
  const priceBatches = splitIntoFixedBatches(prices, config.stacks.maxBatchSize);

  const version = network.isMainnet() ? TransactionVersion.Mainnet : TransactionVersion.Testnet;
  const address = getAddressFromPrivateKey(config.stacks.secretKey, version);

  let nonce = await getAccountNonce(address);
  let useBackup = false;

  for (let batchIndex = 0; batchIndex < keyBatches.length; batchIndex++) {
    const keyBatch = keyBatches[batchIndex];
    const priceBatch = priceBatches[batchIndex];

    const entries = keyBatch.map((key, index) => ({
      key: stringAsciiCV(key),
      value: uintCV(toFixedPoint(priceBatch[index], config.oracleDecimals)),
      timestamp: uintCV(date),
    }));

    const values = listCV(entries.map(tupleCV));

    let attempt = 0;
    const maxRetries = config.stacks.maxRetryAttempts;

    while (attempt < maxRetries) {
      try {
        const batchTxOptions = {
          contractAddress: config.stacks.contract,
          contractName: config.stacks.contractName,
          functionName: 'set-multiple-values',
          functionArgs: [values],
          senderKey: config.stacks.secretKey,
          network: useBackup && backupNetwork ? backupNetwork : network, // Use backup if needed
          anchorMode: AnchorMode.Any,
          nonce,
        };

        const contractCall = await makeContractCall(batchTxOptions);
        const estimatedFee = await estimateContractFunctionCall(contractCall);

        let fee = (estimatedFee * config.stacks.feeRate) / 100n;
        if (attempt > 0) {
          const rate = 100n + BigInt(attempt) * 10n;
          fee = (fee * rate) / 100n;
        }

        const signedTransaction = await makeContractCall({ ...batchTxOptions, fee });
        const broadcastResponse = await broadcastTransaction(
          signedTransaction,
          batchTxOptions.network,
        );

        if (broadcastResponse.error) {
          throw new Error(`Transaction failed with error: ${broadcastResponse.reason}`);
        }

        const txId = broadcastResponse.txid;
        console.log(`Batch ${batchIndex + 1} Transaction ID: ${txId}`);
        nonce += 1n;
        break; // Exit loop if transaction is successful
      } catch (error) {
        attempt++;
        console.error(`Transaction failed. Attempt ${attempt} of ${maxRetries}. Error:`, error);

        if (attempt === 1 && backupNetwork) {
          console.error('Switching to backup node.');
          useBackup = true;
        }

        if (attempt >= maxRetries) {
          console.error('Max retry attempts reached. Transaction failed.');
          throw error;
        }
      }
    }
  }

  console.log('Oracle updated');
}

const NONCE_LOOKUP_ATTEMPTS = 3;
const NONCE_LOOKUP_TIMEOUT_MS = 10_000;
const NONCE_LOOKUP_RETRY_DELAY_MS = 5_000;

// The API's AddressNonces type says number, but the API returns null for an account that has
// never executed a tx.
interface AddressNonces {
  last_executed_tx_nonce: number | null;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function describeError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return err.response ? `HTTP ${err.response.status}` : `${err.code ?? 'error'}: ${err.message}`;
  }
  return err instanceof Error ? err.message : String(err);
}

// The next nonce is the highest *executed* nonce + 1, read from the API's per-address nonce index.
//
// This used to take the newest mined tx sorted by burn_block_time. Bitcoin block timestamps are
// not monotonic, so when nonce N landed in a burn block stamped earlier than N-1's, the lookup
// returned N-1 and the feeder re-sent the used nonce N (BadNonce) until an outside tx from the
// wallet moved it on: stalls of 8-32 h on 2026-11-22, 11-24 and 11-26. The same query also
// returned Hiro 504s that crashed the process: 13:10-14:25 UTC on 2026-11-30.
//
// Mempool txs are not counted (possible_next_nonce would count them), so the nonce still follows
// the last executed tx, as it did before.
export async function getAccountNonce(
  address: string,
  retryDelayMs = NONCE_LOOKUP_RETRY_DELAY_MS,
): Promise<bigint> {
  const urls = [config.stacks.rpcUrl, config.stacks.backupRpcUrl].filter((url): url is string =>
    Boolean(url),
  );
  let lastError: unknown = new Error('no Stacks RPC URL configured');

  for (const url of urls) {
    for (let attempt = 1; attempt <= NONCE_LOOKUP_ATTEMPTS; attempt++) {
      try {
        const res = await axios.get<AddressNonces>(
          `${url}/extended/v1/address/${address}/nonces`,
          { timeout: NONCE_LOOKUP_TIMEOUT_MS },
        );
        const lastExecuted = res.data.last_executed_tx_nonce;
        return lastExecuted === null ? 0n : BigInt(lastExecuted) + 1n;
      } catch (err) {
        lastError = err;
        console.error(
          `Nonce lookup on ${url} failed (attempt ${attempt} of ${NONCE_LOOKUP_ATTEMPTS}): ${describeError(err)}`,
        );
        if (attempt < NONCE_LOOKUP_ATTEMPTS) {
          await sleep(retryDelayMs);
        }
      }
    }
  }

  throw new Error(`Nonce lookup failed on every Stacks RPC: ${describeError(lastError)}`);
}
