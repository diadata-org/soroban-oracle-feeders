import * as __compactRuntime from '@midnight-ntwrk/compact-runtime';
__compactRuntime.checkRuntimeVersion('0.21.0');

const _descriptor_0 = new __compactRuntime.CompactTypeUnsignedInteger(18446744073709551615n, 8);

const _descriptor_1 = __compactRuntime.CompactTypeOpaqueString;

const _descriptor_2 = new __compactRuntime.CompactTypeUnsignedInteger(340282366920938463463374607431768211455n, 16);

class _OracleValue_0 {
  alignment() {
    return _descriptor_2.alignment().concat(_descriptor_2.alignment());
  }
  fromValue(value_0) {
    return {
      value: _descriptor_2.fromValue(value_0),
      timestamp: _descriptor_2.fromValue(value_0)
    }
  }
  toValue(value_0) {
    return _descriptor_2.toValue(value_0.value).concat(_descriptor_2.toValue(value_0.timestamp));
  }
}

const _descriptor_3 = new _OracleValue_0();

const _descriptor_4 = __compactRuntime.CompactTypeBoolean;

const _descriptor_5 = new __compactRuntime.CompactTypeBytes(32);

class _Maybe_0 {
  alignment() {
    return _descriptor_4.alignment().concat(_descriptor_5.alignment());
  }
  fromValue(value_0) {
    return {
      is_some: _descriptor_4.fromValue(value_0),
      value: _descriptor_5.fromValue(value_0)
    }
  }
  toValue(value_0) {
    return _descriptor_4.toValue(value_0.is_some).concat(_descriptor_5.toValue(value_0.value));
  }
}

const _descriptor_6 = new _Maybe_0();

class _tuple_0 {
  alignment() {
    return _descriptor_1.alignment().concat(_descriptor_3.alignment());
  }
  fromValue(value_0) {
    return [
      _descriptor_1.fromValue(value_0),
      _descriptor_3.fromValue(value_0)
    ]
  }
  toValue(value_0) {
    return _descriptor_1.toValue(value_0[0]).concat(_descriptor_3.toValue(value_0[1]));
  }
}

const _descriptor_7 = new _tuple_0();

const _descriptor_8 = new __compactRuntime.CompactTypeVector(10, _descriptor_7);

const _descriptor_9 = new __compactRuntime.CompactTypeVector(2, _descriptor_5);

class _Either_0 {
  alignment() {
    return _descriptor_4.alignment().concat(_descriptor_5.alignment().concat(_descriptor_5.alignment()));
  }
  fromValue(value_0) {
    return {
      is_left: _descriptor_4.fromValue(value_0),
      left: _descriptor_5.fromValue(value_0),
      right: _descriptor_5.fromValue(value_0)
    }
  }
  toValue(value_0) {
    return _descriptor_4.toValue(value_0.is_left).concat(_descriptor_5.toValue(value_0.left).concat(_descriptor_5.toValue(value_0.right)));
  }
}

const _descriptor_10 = new _Either_0();

class _ContractAddress_0 {
  alignment() {
    return _descriptor_5.alignment();
  }
  fromValue(value_0) {
    return {
      bytes: _descriptor_5.fromValue(value_0)
    }
  }
  toValue(value_0) {
    return _descriptor_5.toValue(value_0.bytes);
  }
}

const _descriptor_11 = new _ContractAddress_0();

class _UserAddress_0 {
  alignment() {
    return _descriptor_5.alignment();
  }
  fromValue(value_0) {
    return {
      bytes: _descriptor_5.fromValue(value_0)
    }
  }
  toValue(value_0) {
    return _descriptor_5.toValue(value_0.bytes);
  }
}

const _descriptor_12 = new _UserAddress_0();

class _Either_1 {
  alignment() {
    return _descriptor_4.alignment().concat(_descriptor_11.alignment().concat(_descriptor_12.alignment()));
  }
  fromValue(value_0) {
    return {
      is_left: _descriptor_4.fromValue(value_0),
      left: _descriptor_11.fromValue(value_0),
      right: _descriptor_12.fromValue(value_0)
    }
  }
  toValue(value_0) {
    return _descriptor_4.toValue(value_0.is_left).concat(_descriptor_11.toValue(value_0.left).concat(_descriptor_12.toValue(value_0.right)));
  }
}

const _descriptor_13 = new _Either_1();

class _Maybe_1 {
  alignment() {
    return _descriptor_4.alignment().concat(_descriptor_13.alignment());
  }
  fromValue(value_0) {
    return {
      is_some: _descriptor_4.fromValue(value_0),
      value: _descriptor_13.fromValue(value_0)
    }
  }
  toValue(value_0) {
    return _descriptor_4.toValue(value_0.is_some).concat(_descriptor_13.toValue(value_0.value));
  }
}

const _descriptor_14 = new _Maybe_1();

const _descriptor_15 = new __compactRuntime.CompactTypeUnsignedInteger(255n, 1);

const _descriptor_16 = new __compactRuntime.CompactTypeUnsignedInteger(4294967295n, 4);

export class Contract {
  witnesses;
  constructor(...args_0) {
    if (args_0.length !== 1) {
      throw new __compactRuntime.CompactError(`Contract constructor: expected 1 argument, received ${args_0.length}`);
    }
    const witnesses_0 = args_0[0];
    if (typeof(witnesses_0) !== 'object') {
      throw new __compactRuntime.CompactError('first (witnesses) argument to Contract constructor is not an object');
    }
    if (typeof(witnesses_0.updater_secret) !== 'function') {
      throw new __compactRuntime.CompactError('first (witnesses) argument to Contract constructor does not contain a function-valued field named updater_secret');
    }
    this.witnesses = witnesses_0;
    this.circuits = {
      get_value: async (...args_1) => {
        if (args_1.length !== 2) {
          throw new __compactRuntime.CompactError(`get_value: expected 2 arguments (as invoked from Typescript), received ${args_1.length}`);
        }
        const contextOrig_0 = args_1[0];
        const key_0 = args_1[1];
        if (!(typeof(contextOrig_0) === 'object' && contextOrig_0.callContext.currentQueryContext != undefined)) {
          __compactRuntime.typeError('get_value',
                                     'argument 1 (as invoked from Typescript)',
                                     'oracle.compact line 30 char 1',
                                     'CircuitContext',
                                     contextOrig_0)
        }
        if (!(typeof (key_0) === 'string')) {
          __compactRuntime.typeError('get_value',
                                     'argument 1 (argument 2 as invoked from Typescript)',
                                     'oracle.compact line 30 char 1',
                                     'Opaque<"string">',
                                     key_0)
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: {
            value: _descriptor_1.toValue(key_0),
            alignment: _descriptor_1.alignment()
          },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: []
        };
        const result_0 = await this._get_value_0(context,
                                                 partialProofData,
                                                 key_0);
        partialProofData.output = { value: _descriptor_3.toValue(result_0), alignment: _descriptor_3.alignment() };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return { result: result_0, context: context, gasCost: context.callContext.currentGasCost };
      },
      set_value: async (...args_1) => {
        if (args_1.length !== 4) {
          throw new __compactRuntime.CompactError(`set_value: expected 4 arguments (as invoked from Typescript), received ${args_1.length}`);
        }
        const contextOrig_0 = args_1[0];
        const key_0 = args_1[1];
        const value_0 = args_1[2];
        const now_s_0 = args_1[3];
        if (!(typeof(contextOrig_0) === 'object' && contextOrig_0.callContext.currentQueryContext != undefined)) {
          __compactRuntime.typeError('set_value',
                                     'argument 1 (as invoked from Typescript)',
                                     'oracle.compact line 44 char 1',
                                     'CircuitContext',
                                     contextOrig_0)
        }
        if (!(typeof (key_0) === 'string')) {
          __compactRuntime.typeError('set_value',
                                     'argument 1 (argument 2 as invoked from Typescript)',
                                     'oracle.compact line 44 char 1',
                                     'Opaque<"string">',
                                     key_0)
        }
        if (!(typeof(value_0) === 'object' && typeof(value_0.value) === 'bigint' && value_0.value >= 0n && value_0.value <= 340282366920938463463374607431768211455n && typeof(value_0.timestamp) === 'bigint' && value_0.timestamp >= 0n && value_0.timestamp <= 340282366920938463463374607431768211455n)) {
          __compactRuntime.typeError('set_value',
                                     'argument 2 (argument 3 as invoked from Typescript)',
                                     'oracle.compact line 44 char 1',
                                     'struct OracleValue<value: Uint<0..340282366920938463463374607431768211456>, timestamp: Uint<0..340282366920938463463374607431768211456>>',
                                     value_0)
        }
        if (!(typeof(now_s_0) === 'bigint' && now_s_0 >= 0n && now_s_0 <= 18446744073709551615n)) {
          __compactRuntime.typeError('set_value',
                                     'argument 3 (argument 4 as invoked from Typescript)',
                                     'oracle.compact line 44 char 1',
                                     'Uint<0..18446744073709551616>',
                                     now_s_0)
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: {
            value: _descriptor_1.toValue(key_0).concat(_descriptor_3.toValue(value_0).concat(_descriptor_0.toValue(now_s_0))),
            alignment: _descriptor_1.alignment().concat(_descriptor_3.alignment().concat(_descriptor_0.alignment()))
          },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: []
        };
        const result_0 = await this._set_value_0(context,
                                                 partialProofData,
                                                 key_0,
                                                 value_0,
                                                 now_s_0);
        partialProofData.output = { value: [], alignment: [] };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return { result: result_0, context: context, gasCost: context.callContext.currentGasCost };
      },
      set_multiple_values: async (...args_1) => {
        if (args_1.length !== 3) {
          throw new __compactRuntime.CompactError(`set_multiple_values: expected 3 arguments (as invoked from Typescript), received ${args_1.length}`);
        }
        const contextOrig_0 = args_1[0];
        const batch_0 = args_1[1];
        const now_s_0 = args_1[2];
        if (!(typeof(contextOrig_0) === 'object' && contextOrig_0.callContext.currentQueryContext != undefined)) {
          __compactRuntime.typeError('set_multiple_values',
                                     'argument 1 (as invoked from Typescript)',
                                     'oracle.compact line 50 char 1',
                                     'CircuitContext',
                                     contextOrig_0)
        }
        if (!(Array.isArray(batch_0) && batch_0.length === 10 && batch_0.every((t) => Array.isArray(t) && t.length === 2  && typeof (t[0]) === 'string' && typeof(t[1]) === 'object' && typeof(t[1].value) === 'bigint' && t[1].value >= 0n && t[1].value <= 340282366920938463463374607431768211455n && typeof(t[1].timestamp) === 'bigint' && t[1].timestamp >= 0n && t[1].timestamp <= 340282366920938463463374607431768211455n))) {
          __compactRuntime.typeError('set_multiple_values',
                                     'argument 1 (argument 2 as invoked from Typescript)',
                                     'oracle.compact line 50 char 1',
                                     'Vector<10, [Opaque<"string">, struct OracleValue<value: Uint<0..340282366920938463463374607431768211456>, timestamp: Uint<0..340282366920938463463374607431768211456>>]>',
                                     batch_0)
        }
        if (!(typeof(now_s_0) === 'bigint' && now_s_0 >= 0n && now_s_0 <= 18446744073709551615n)) {
          __compactRuntime.typeError('set_multiple_values',
                                     'argument 2 (argument 3 as invoked from Typescript)',
                                     'oracle.compact line 50 char 1',
                                     'Uint<0..18446744073709551616>',
                                     now_s_0)
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: {
            value: _descriptor_8.toValue(batch_0).concat(_descriptor_0.toValue(now_s_0)),
            alignment: _descriptor_8.alignment().concat(_descriptor_0.alignment())
          },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: []
        };
        const result_0 = await this._set_multiple_values_0(context,
                                                           partialProofData,
                                                           batch_0,
                                                           now_s_0);
        partialProofData.output = { value: [], alignment: [] };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return { result: result_0, context: context, gasCost: context.callContext.currentGasCost };
      },
      remove_value: async (...args_1) => {
        if (args_1.length !== 2) {
          throw new __compactRuntime.CompactError(`remove_value: expected 2 arguments (as invoked from Typescript), received ${args_1.length}`);
        }
        const contextOrig_0 = args_1[0];
        const key_0 = args_1[1];
        if (!(typeof(contextOrig_0) === 'object' && contextOrig_0.callContext.currentQueryContext != undefined)) {
          __compactRuntime.typeError('remove_value',
                                     'argument 1 (as invoked from Typescript)',
                                     'oracle.compact line 60 char 1',
                                     'CircuitContext',
                                     contextOrig_0)
        }
        if (!(typeof (key_0) === 'string')) {
          __compactRuntime.typeError('remove_value',
                                     'argument 1 (argument 2 as invoked from Typescript)',
                                     'oracle.compact line 60 char 1',
                                     'Opaque<"string">',
                                     key_0)
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: {
            value: _descriptor_1.toValue(key_0),
            alignment: _descriptor_1.alignment()
          },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: []
        };
        const result_0 = await this._remove_value_0(context,
                                                    partialProofData,
                                                    key_0);
        partialProofData.output = { value: [], alignment: [] };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return { result: result_0, context: context, gasCost: context.callContext.currentGasCost };
      },
      propose_oracle_updater: async (...args_1) => {
        if (args_1.length !== 2) {
          throw new __compactRuntime.CompactError(`propose_oracle_updater: expected 2 arguments (as invoked from Typescript), received ${args_1.length}`);
        }
        const contextOrig_0 = args_1[0];
        const new_commitment_0 = args_1[1];
        if (!(typeof(contextOrig_0) === 'object' && contextOrig_0.callContext.currentQueryContext != undefined)) {
          __compactRuntime.typeError('propose_oracle_updater',
                                     'argument 1 (as invoked from Typescript)',
                                     'oracle.compact line 71 char 1',
                                     'CircuitContext',
                                     contextOrig_0)
        }
        if (!(new_commitment_0.buffer instanceof ArrayBuffer && new_commitment_0.BYTES_PER_ELEMENT === 1 && new_commitment_0.length === 32)) {
          __compactRuntime.typeError('propose_oracle_updater',
                                     'argument 1 (argument 2 as invoked from Typescript)',
                                     'oracle.compact line 71 char 1',
                                     'Bytes<32>',
                                     new_commitment_0)
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: {
            value: _descriptor_5.toValue(new_commitment_0),
            alignment: _descriptor_5.alignment()
          },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: []
        };
        const result_0 = await this._propose_oracle_updater_0(context,
                                                              partialProofData,
                                                              new_commitment_0);
        partialProofData.output = { value: [], alignment: [] };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return { result: result_0, context: context, gasCost: context.callContext.currentGasCost };
      },
      cancel_oracle_updater_handover: async (...args_1) => {
        if (args_1.length !== 1) {
          throw new __compactRuntime.CompactError(`cancel_oracle_updater_handover: expected 1 argument (as invoked from Typescript), received ${args_1.length}`);
        }
        const contextOrig_0 = args_1[0];
        if (!(typeof(contextOrig_0) === 'object' && contextOrig_0.callContext.currentQueryContext != undefined)) {
          __compactRuntime.typeError('cancel_oracle_updater_handover',
                                     'argument 1 (as invoked from Typescript)',
                                     'oracle.compact line 76 char 1',
                                     'CircuitContext',
                                     contextOrig_0)
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: { value: [], alignment: [] },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: []
        };
        const result_0 = await this._cancel_oracle_updater_handover_0(context,
                                                                      partialProofData);
        partialProofData.output = { value: [], alignment: [] };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return { result: result_0, context: context, gasCost: context.callContext.currentGasCost };
      },
      accept_oracle_updater: async (...args_1) => {
        if (args_1.length !== 1) {
          throw new __compactRuntime.CompactError(`accept_oracle_updater: expected 1 argument (as invoked from Typescript), received ${args_1.length}`);
        }
        const contextOrig_0 = args_1[0];
        if (!(typeof(contextOrig_0) === 'object' && contextOrig_0.callContext.currentQueryContext != undefined)) {
          __compactRuntime.typeError('accept_oracle_updater',
                                     'argument 1 (as invoked from Typescript)',
                                     'oracle.compact line 81 char 1',
                                     'CircuitContext',
                                     contextOrig_0)
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: { value: [], alignment: [] },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: []
        };
        const result_0 = await this._accept_oracle_updater_0(context,
                                                             partialProofData);
        partialProofData.output = { value: [], alignment: [] };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return { result: result_0, context: context, gasCost: context.callContext.currentGasCost };
      },
      set_max_clock_ahead: async (...args_1) => {
        if (args_1.length !== 2) {
          throw new __compactRuntime.CompactError(`set_max_clock_ahead: expected 2 arguments (as invoked from Typescript), received ${args_1.length}`);
        }
        const contextOrig_0 = args_1[0];
        const seconds_0 = args_1[1];
        if (!(typeof(contextOrig_0) === 'object' && contextOrig_0.callContext.currentQueryContext != undefined)) {
          __compactRuntime.typeError('set_max_clock_ahead',
                                     'argument 1 (as invoked from Typescript)',
                                     'oracle.compact line 93 char 1',
                                     'CircuitContext',
                                     contextOrig_0)
        }
        if (!(typeof(seconds_0) === 'bigint' && seconds_0 >= 0n && seconds_0 <= 18446744073709551615n)) {
          __compactRuntime.typeError('set_max_clock_ahead',
                                     'argument 1 (argument 2 as invoked from Typescript)',
                                     'oracle.compact line 93 char 1',
                                     'Uint<0..18446744073709551616>',
                                     seconds_0)
        }
        const context = __compactRuntime.copyCircuitContext(contextOrig_0);
        const partialProofData = {
          input: {
            value: _descriptor_0.toValue(seconds_0),
            alignment: _descriptor_0.alignment()
          },
          output: undefined,
          publicTranscript: [],
          privateTranscriptOutputs: []
        };
        const result_0 = await this._set_max_clock_ahead_0(context,
                                                           partialProofData,
                                                           seconds_0);
        partialProofData.output = { value: [], alignment: [] };
        __compactRuntime.finalizeCallProofData(context, partialProofData);
        return { result: result_0, context: context, gasCost: context.callContext.currentGasCost };
      },
      async updater_commitment_of(context, ...args_1) {
        return { result: pureCircuits.updater_commitment_of(...args_1), context };
      }
    };
    this.impureCircuits = {
      get_value: this.circuits.get_value,
      set_value: this.circuits.set_value,
      set_multiple_values: this.circuits.set_multiple_values,
      remove_value: this.circuits.remove_value,
      propose_oracle_updater: this.circuits.propose_oracle_updater,
      cancel_oracle_updater_handover: this.circuits.cancel_oracle_updater_handover,
      accept_oracle_updater: this.circuits.accept_oracle_updater,
      set_max_clock_ahead: this.circuits.set_max_clock_ahead
    };
    this.provableCircuits = {
      get_value: this.circuits.get_value,
      set_value: this.circuits.set_value,
      set_multiple_values: this.circuits.set_multiple_values,
      remove_value: this.circuits.remove_value,
      propose_oracle_updater: this.circuits.propose_oracle_updater,
      cancel_oracle_updater_handover: this.circuits.cancel_oracle_updater_handover,
      accept_oracle_updater: this.circuits.accept_oracle_updater,
      set_max_clock_ahead: this.circuits.set_max_clock_ahead
    };
  }
  async initialState(...args_0) {
    if (args_0.length !== 3) {
      throw new __compactRuntime.CompactError(`Contract state constructor: expected 3 arguments (as invoked from Typescript), received ${args_0.length}`);
    }
    const constructorContext_0 = args_0[0];
    const commitment_0 = args_0[1];
    const maxClockAheadS_0 = args_0[2];
    if (typeof(constructorContext_0) !== 'object') {
      throw new __compactRuntime.CompactError(`Contract state constructor: expected 'constructorContext' in argument 1 (as invoked from Typescript) to be an object`);
    }
    if (!('initialPrivateState' in constructorContext_0)) {
      throw new __compactRuntime.CompactError(`Contract state constructor: expected 'initialPrivateState' in argument 1 (as invoked from Typescript)`);
    }
    if (!('initialZswapLocalState' in constructorContext_0)) {
      throw new __compactRuntime.CompactError(`Contract state constructor: expected 'initialZswapLocalState' in argument 1 (as invoked from Typescript)`);
    }
    if (typeof(constructorContext_0.initialZswapLocalState) !== 'object') {
      throw new __compactRuntime.CompactError(`Contract state constructor: expected 'initialZswapLocalState' in argument 1 (as invoked from Typescript) to be an object`);
    }
    if (!(commitment_0.buffer instanceof ArrayBuffer && commitment_0.BYTES_PER_ELEMENT === 1 && commitment_0.length === 32)) {
      __compactRuntime.typeError('Contract state constructor',
                                 'argument 1 (argument 2 as invoked from Typescript)',
                                 'oracle.compact line 24 char 1',
                                 'Bytes<32>',
                                 commitment_0)
    }
    if (!(typeof(maxClockAheadS_0) === 'bigint' && maxClockAheadS_0 >= 0n && maxClockAheadS_0 <= 18446744073709551615n)) {
      __compactRuntime.typeError('Contract state constructor',
                                 'argument 2 (argument 3 as invoked from Typescript)',
                                 'oracle.compact line 24 char 1',
                                 'Uint<0..18446744073709551616>',
                                 maxClockAheadS_0)
    }
    const state_0 = new __compactRuntime.ContractState();
    let stateValue_0 = __compactRuntime.StateValue.newArray();
    stateValue_0 = stateValue_0.arrayPush(__compactRuntime.StateValue.newNull());
    stateValue_0 = stateValue_0.arrayPush(__compactRuntime.StateValue.newNull());
    stateValue_0 = stateValue_0.arrayPush(__compactRuntime.StateValue.newNull());
    stateValue_0 = stateValue_0.arrayPush(__compactRuntime.StateValue.newNull());
    state_0.data = new __compactRuntime.ChargedState(stateValue_0);
    state_0.setOperation('get_value', new __compactRuntime.ContractOperation());
    state_0.setOperation('set_value', new __compactRuntime.ContractOperation());
    state_0.setOperation('set_multiple_values', new __compactRuntime.ContractOperation());
    state_0.setOperation('remove_value', new __compactRuntime.ContractOperation());
    state_0.setOperation('propose_oracle_updater', new __compactRuntime.ContractOperation());
    state_0.setOperation('cancel_oracle_updater_handover', new __compactRuntime.ContractOperation());
    state_0.setOperation('accept_oracle_updater', new __compactRuntime.ContractOperation());
    state_0.setOperation('set_max_clock_ahead', new __compactRuntime.ContractOperation());
    const context = __compactRuntime.createCircuitContext({circuitId: 'constructor', contractAddress: __compactRuntime.dummyContractAddress(), coinPublicKeyOrZswapState: constructorContext_0.initialZswapLocalState.coinPublicKey, contractState: state_0.data, privateState: constructorContext_0.initialPrivateState});
    const partialProofData = {
      input: { value: [], alignment: [] },
      output: undefined,
      publicTranscript: [],
      privateTranscriptOutputs: []
    };
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(0n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_5.toValue(new Uint8Array(32)),
                                                                                              alignment: _descriptor_5.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(1n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_6.toValue({ is_some: false, value: new Uint8Array(32) }),
                                                                                              alignment: _descriptor_6.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(2n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newMap(
                                                          new __compactRuntime.StateMap()
                                                        ).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(3n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_0.toValue(0n),
                                                                                              alignment: _descriptor_0.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(0n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_5.toValue(commitment_0),
                                                                                              alignment: _descriptor_5.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    const tmp_0 = this._none_0();
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(1n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_6.toValue(tmp_0),
                                                                                              alignment: _descriptor_6.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    await this._set_clock_limit_0(context, partialProofData, maxClockAheadS_0);
    state_0.data = new __compactRuntime.ChargedState(context.callContext.currentQueryContext.state.state);
    return {
      currentContractState: state_0,
      currentPrivateState: context.callContext.currentPrivateState,
      currentZswapLocalState: context.callContext.currentZswapLocalState
    }
  }
  _some_0(value_0) { return { is_some: true, value: value_0 }; }
  _none_0() { return { is_some: false, value: new Uint8Array(32) }; }
  async _blockTimeLt_0(context, partialProofData, time_0) {
    return _descriptor_4.fromValue(__compactRuntime.queryLedgerState(context,
                                                                     partialProofData,
                                                                     [
                                                                      { dup: { n: 2 } },
                                                                      { idx: { cached: true,
                                                                               pushPath: false,
                                                                               path: [
                                                                                      { tag: 'value',
                                                                                        value: { value: _descriptor_15.toValue(2n),
                                                                                                 alignment: _descriptor_15.alignment() } }] } },
                                                                      { push: { storage: false,
                                                                                value: __compactRuntime.StateValue.newCell({ value: _descriptor_0.toValue(time_0),
                                                                                                                             alignment: _descriptor_0.alignment() }).encode() } },
                                                                      'lt',
                                                                      { popeq: { cached: true,
                                                                                 result: undefined } }]).value);
  }
  async _blockTimeGte_0(context, partialProofData, time_0) {
    return !await this._blockTimeLt_0(context, partialProofData, time_0);
  }
  _persistentHash_0(value_0) {
    const result_0 = __compactRuntime.persistentHash(_descriptor_9, value_0);
    return result_0;
  }
  _updater_secret_0(context, partialProofData) {
    const witnessContext_0 = __compactRuntime.createWitnessContext(ledger(context.callContext.currentQueryContext.state), context.callContext.currentPrivateState, context.callContext.currentQueryContext.address);
    const [nextPrivateState_0, result_0] = this.witnesses.updater_secret(witnessContext_0);
    context.callContext.currentPrivateState = nextPrivateState_0;
    if (!(result_0.buffer instanceof ArrayBuffer && result_0.BYTES_PER_ELEMENT === 1 && result_0.length === 32)) {
      __compactRuntime.typeError('updater_secret',
                                 'return value',
                                 'oracle.compact line 22 char 1',
                                 'Bytes<32>',
                                 result_0)
    }
    partialProofData.privateTranscriptOutputs.push({
      value: _descriptor_5.toValue(result_0),
      alignment: _descriptor_5.alignment()
    });
    return result_0;
  }
  async _get_value_0(context, partialProofData, key_0) {
    if (!_descriptor_4.fromValue(__compactRuntime.queryLedgerState(context,
                                                                   partialProofData,
                                                                   [
                                                                    { dup: { n: 0 } },
                                                                    { idx: { cached: false,
                                                                             pushPath: false,
                                                                             path: [
                                                                                    { tag: 'value',
                                                                                      value: { value: _descriptor_15.toValue(2n),
                                                                                               alignment: _descriptor_15.alignment() } }] } },
                                                                    { push: { storage: false,
                                                                              value: __compactRuntime.StateValue.newCell({ value: _descriptor_1.toValue(key_0),
                                                                                                                           alignment: _descriptor_1.alignment() }).encode() } },
                                                                    'member',
                                                                    { popeq: { cached: true,
                                                                               result: undefined } }]).value))
    {
      return { value: 0n, timestamp: 0n };
    } else {
      return _descriptor_3.fromValue(__compactRuntime.queryLedgerState(context,
                                                                       partialProofData,
                                                                       [
                                                                        { dup: { n: 0 } },
                                                                        { idx: { cached: false,
                                                                                 pushPath: false,
                                                                                 path: [
                                                                                        { tag: 'value',
                                                                                          value: { value: _descriptor_15.toValue(2n),
                                                                                                   alignment: _descriptor_15.alignment() } }] } },
                                                                        { idx: { cached: false,
                                                                                 pushPath: false,
                                                                                 path: [
                                                                                        { tag: 'value',
                                                                                          value: { value: _descriptor_1.toValue(key_0),
                                                                                                   alignment: _descriptor_1.alignment() } }] } },
                                                                        { popeq: { cached: false,
                                                                                   result: undefined } }]).value);
    }
  }
  async _set_value_0(context, partialProofData, key_0, value_0, now_s_0) {
    await this._assert_oracle_updater_0(context, partialProofData);
    await this._assert_writer_clock_0(context, partialProofData, now_s_0);
    await this._write_if_newer_0(context,
                                 partialProofData,
                                 key_0,
                                 value_0,
                                 now_s_0);
    return [];
  }
  async _set_multiple_values_0(context, partialProofData, batch_0, now_s_0) {
    await this._assert_oracle_updater_0(context, partialProofData);
    await this._assert_writer_clock_0(context, partialProofData, now_s_0);
    await this._folder_0(context,
                         partialProofData,
                         (async (context, partialProofData, t_0, entry_0) =>
                          {
                            await this._write_if_newer_0(context,
                                                         partialProofData,
                                                         entry_0[0],
                                                         entry_0[1],
                                                         now_s_0);
                            return t_0;
                          }),
                         [],
                         batch_0);
    return [];
  }
  async _remove_value_0(context, partialProofData, key_0) {
    await this._assert_oracle_updater_0(context, partialProofData);
    const k_0 = key_0;
    if (_descriptor_4.fromValue(__compactRuntime.queryLedgerState(context,
                                                                  partialProofData,
                                                                  [
                                                                   { dup: { n: 0 } },
                                                                   { idx: { cached: false,
                                                                            pushPath: false,
                                                                            path: [
                                                                                   { tag: 'value',
                                                                                     value: { value: _descriptor_15.toValue(2n),
                                                                                              alignment: _descriptor_15.alignment() } }] } },
                                                                   { push: { storage: false,
                                                                             value: __compactRuntime.StateValue.newCell({ value: _descriptor_1.toValue(k_0),
                                                                                                                          alignment: _descriptor_1.alignment() }).encode() } },
                                                                   'member',
                                                                   { popeq: { cached: true,
                                                                              result: undefined } }]).value))
    {
      __compactRuntime.queryLedgerState(context,
                                        partialProofData,
                                        [
                                         { idx: { cached: false,
                                                  pushPath: true,
                                                  path: [
                                                         { tag: 'value',
                                                           value: { value: _descriptor_15.toValue(2n),
                                                                    alignment: _descriptor_15.alignment() } }] } },
                                         { push: { storage: false,
                                                   value: __compactRuntime.StateValue.newCell({ value: _descriptor_1.toValue(k_0),
                                                                                                alignment: _descriptor_1.alignment() }).encode() } },
                                         { rem: { cached: false } },
                                         { ins: { cached: true, n: 1 } }]);
    }
    return [];
  }
  async _propose_oracle_updater_0(context, partialProofData, new_commitment_0) {
    await this._assert_oracle_updater_0(context, partialProofData);
    const tmp_0 = this._some_0(new_commitment_0);
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(1n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_6.toValue(tmp_0),
                                                                                              alignment: _descriptor_6.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    return [];
  }
  async _cancel_oracle_updater_handover_0(context, partialProofData) {
    await this._assert_oracle_updater_0(context, partialProofData);
    const tmp_0 = this._none_0();
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(1n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_6.toValue(tmp_0),
                                                                                              alignment: _descriptor_6.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    return [];
  }
  async _accept_oracle_updater_0(context, partialProofData) {
    const pending_0 = _descriptor_6.fromValue(__compactRuntime.queryLedgerState(context,
                                                                                partialProofData,
                                                                                [
                                                                                 { dup: { n: 0 } },
                                                                                 { idx: { cached: false,
                                                                                          pushPath: false,
                                                                                          path: [
                                                                                                 { tag: 'value',
                                                                                                   value: { value: _descriptor_15.toValue(1n),
                                                                                                            alignment: _descriptor_15.alignment() } }] } },
                                                                                 { popeq: { cached: false,
                                                                                            result: undefined } }]).value);
    __compactRuntime.assert(pending_0.is_some, 'No updater handover is pending');
    __compactRuntime.assert(this._equal_0(this._updater_commitment_of_0(this._updater_secret_0(context,
                                                                                               partialProofData)),
                                          pending_0.value),
                            'Caller is not the proposed oracle updater');
    const tmp_0 = pending_0.value;
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(0n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_5.toValue(tmp_0),
                                                                                              alignment: _descriptor_5.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    const tmp_1 = this._none_0();
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(1n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_6.toValue(tmp_1),
                                                                                              alignment: _descriptor_6.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    return [];
  }
  async _set_max_clock_ahead_0(context, partialProofData, seconds_0) {
    await this._assert_oracle_updater_0(context, partialProofData);
    await this._set_clock_limit_0(context, partialProofData, seconds_0);
    return [];
  }
  _updater_commitment_of_0(secret_0) {
    return this._persistentHash_0([new Uint8Array([100, 105, 97, 58, 111, 114, 97, 99, 108, 101, 58, 117, 112, 100, 97, 116, 101, 114, 58, 118, 49, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
                                   secret_0]);
  }
  async _assert_oracle_updater_0(context, partialProofData) {
    __compactRuntime.assert(this._equal_1(this._updater_commitment_of_0(this._updater_secret_0(context,
                                                                                               partialProofData)),
                                          _descriptor_5.fromValue(__compactRuntime.queryLedgerState(context,
                                                                                                    partialProofData,
                                                                                                    [
                                                                                                     { dup: { n: 0 } },
                                                                                                     { idx: { cached: false,
                                                                                                              pushPath: false,
                                                                                                              path: [
                                                                                                                     { tag: 'value',
                                                                                                                       value: { value: _descriptor_15.toValue(0n),
                                                                                                                                alignment: _descriptor_15.alignment() } }] } },
                                                                                                     { popeq: { cached: false,
                                                                                                                result: undefined } }]).value)),
                            'Caller is not the oracle updater');
    return [];
  }
  async _set_clock_limit_0(context, partialProofData, seconds_0) {
    const s_0 = seconds_0;
    __compactRuntime.assert(s_0 > 0n && s_0 <= 86400n,
                            'The clock limit must be 1 to 86400 seconds');
    __compactRuntime.queryLedgerState(context,
                                      partialProofData,
                                      [
                                       { push: { storage: false,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_15.toValue(3n),
                                                                                              alignment: _descriptor_15.alignment() }).encode() } },
                                       { push: { storage: true,
                                                 value: __compactRuntime.StateValue.newCell({ value: _descriptor_0.toValue(s_0),
                                                                                              alignment: _descriptor_0.alignment() }).encode() } },
                                       { ins: { cached: false, n: 1 } }]);
    return [];
  }
  async _assert_writer_clock_0(context, partialProofData, now_s_0) {
    const now_0 = now_s_0;
    const limit_0 = _descriptor_0.fromValue(__compactRuntime.queryLedgerState(context,
                                                                              partialProofData,
                                                                              [
                                                                               { dup: { n: 0 } },
                                                                               { idx: { cached: false,
                                                                                        pushPath: false,
                                                                                        path: [
                                                                                               { tag: 'value',
                                                                                                 value: { value: _descriptor_15.toValue(3n),
                                                                                                          alignment: _descriptor_15.alignment() } }] } },
                                                                               { popeq: { cached: false,
                                                                                          result: undefined } }]).value);
    __compactRuntime.assert(now_0 > limit_0, 'Writer clock is not a Unix time');
    __compactRuntime.assert(await this._blockTimeGte_0(context,
                                                       partialProofData,
                                                       (__compactRuntime.assert(now_0
                                                                                >=
                                                                                limit_0,
                                                                                'result of subtraction would be negative'),
                                                        now_0 - limit_0)),
                            'Writer clock is ahead of the block time');
    return [];
  }
  async _write_if_newer_0(context, partialProofData, key_0, value_0, now_s_0) {
    const k_0 = key_0;
    const v_0 = value_0;
    let t_0;
    __compactRuntime.assert((t_0 = v_0.timestamp, t_0 < (now_s_0 + 1n) * 1000n),
                            'Timestamp is after the writer clock');
    if (_descriptor_4.fromValue(__compactRuntime.queryLedgerState(context,
                                                                  partialProofData,
                                                                  [
                                                                   { dup: { n: 0 } },
                                                                   { idx: { cached: false,
                                                                            pushPath: false,
                                                                            path: [
                                                                                   { tag: 'value',
                                                                                     value: { value: _descriptor_15.toValue(2n),
                                                                                              alignment: _descriptor_15.alignment() } }] } },
                                                                   { push: { storage: false,
                                                                             value: __compactRuntime.StateValue.newCell({ value: _descriptor_1.toValue(k_0),
                                                                                                                          alignment: _descriptor_1.alignment() }).encode() } },
                                                                   'member',
                                                                   { popeq: { cached: true,
                                                                              result: undefined } }]).value))
    {
      let t_1;
      if (t_1 = _descriptor_3.fromValue(__compactRuntime.queryLedgerState(context,
                                                                          partialProofData,
                                                                          [
                                                                           { dup: { n: 0 } },
                                                                           { idx: { cached: false,
                                                                                    pushPath: false,
                                                                                    path: [
                                                                                           { tag: 'value',
                                                                                             value: { value: _descriptor_15.toValue(2n),
                                                                                                      alignment: _descriptor_15.alignment() } }] } },
                                                                           { idx: { cached: false,
                                                                                    pushPath: false,
                                                                                    path: [
                                                                                           { tag: 'value',
                                                                                             value: { value: _descriptor_1.toValue(k_0),
                                                                                                      alignment: _descriptor_1.alignment() } }] } },
                                                                           { popeq: { cached: false,
                                                                                      result: undefined } }]).value).timestamp,
          t_1 < v_0.timestamp)
      {
        __compactRuntime.queryLedgerState(context,
                                          partialProofData,
                                          [
                                           { idx: { cached: false,
                                                    pushPath: true,
                                                    path: [
                                                           { tag: 'value',
                                                             value: { value: _descriptor_15.toValue(2n),
                                                                      alignment: _descriptor_15.alignment() } }] } },
                                           { push: { storage: false,
                                                     value: __compactRuntime.StateValue.newCell({ value: _descriptor_1.toValue(k_0),
                                                                                                  alignment: _descriptor_1.alignment() }).encode() } },
                                           { push: { storage: true,
                                                     value: __compactRuntime.StateValue.newCell({ value: _descriptor_3.toValue(v_0),
                                                                                                  alignment: _descriptor_3.alignment() }).encode() } },
                                           { ins: { cached: false, n: 1 } },
                                           { ins: { cached: true, n: 1 } }]);
      }
    } else {
      __compactRuntime.queryLedgerState(context,
                                        partialProofData,
                                        [
                                         { idx: { cached: false,
                                                  pushPath: true,
                                                  path: [
                                                         { tag: 'value',
                                                           value: { value: _descriptor_15.toValue(2n),
                                                                    alignment: _descriptor_15.alignment() } }] } },
                                         { push: { storage: false,
                                                   value: __compactRuntime.StateValue.newCell({ value: _descriptor_1.toValue(k_0),
                                                                                                alignment: _descriptor_1.alignment() }).encode() } },
                                         { push: { storage: true,
                                                   value: __compactRuntime.StateValue.newCell({ value: _descriptor_3.toValue(v_0),
                                                                                                alignment: _descriptor_3.alignment() }).encode() } },
                                         { ins: { cached: false, n: 1 } },
                                         { ins: { cached: true, n: 1 } }]);
    }
    return [];
  }
  async _folder_0(context, partialProofData, f, x, a0) {
    for (let i = 0; i < 10; i++) { x = await f(context, partialProofData, x, a0[i]); }
    return x;
  }
  _equal_0(x0, y0) {
    if (!x0.every((x, i) => y0[i] === x)) { return false; }
    return true;
  }
  _equal_1(x0, y0) {
    if (!x0.every((x, i) => y0[i] === x)) { return false; }
    return true;
  }
}
export function ledger(stateOrChargedState) {
  const state = stateOrChargedState instanceof __compactRuntime.StateValue ? stateOrChargedState : stateOrChargedState.state;
  const chargedState = stateOrChargedState instanceof __compactRuntime.StateValue ? new __compactRuntime.ChargedState(stateOrChargedState) : stateOrChargedState;
  const context = {
    callContext: { currentQueryContext: new __compactRuntime.QueryContext(chargedState, __compactRuntime.dummyContractAddress()), currentGasCost: __compactRuntime.emptyRunningCost() },
    costModel: __compactRuntime.CostModel.initialCostModel()
  };
  const partialProofData = {
    input: { value: [], alignment: [] },
    output: undefined,
    publicTranscript: [],
    privateTranscriptOutputs: []
  };
  return {
    get updater_commitment() {
      return _descriptor_5.fromValue(__compactRuntime.queryLedgerState(context,
                                                                       partialProofData,
                                                                       [
                                                                        { dup: { n: 0 } },
                                                                        { idx: { cached: false,
                                                                                 pushPath: false,
                                                                                 path: [
                                                                                        { tag: 'value',
                                                                                          value: { value: _descriptor_15.toValue(0n),
                                                                                                   alignment: _descriptor_15.alignment() } }] } },
                                                                        { popeq: { cached: false,
                                                                                   result: undefined } }]).value);
    },
    get pending_updater_commitment() {
      return _descriptor_6.fromValue(__compactRuntime.queryLedgerState(context,
                                                                       partialProofData,
                                                                       [
                                                                        { dup: { n: 0 } },
                                                                        { idx: { cached: false,
                                                                                 pushPath: false,
                                                                                 path: [
                                                                                        { tag: 'value',
                                                                                          value: { value: _descriptor_15.toValue(1n),
                                                                                                   alignment: _descriptor_15.alignment() } }] } },
                                                                        { popeq: { cached: false,
                                                                                   result: undefined } }]).value);
    },
    values: {
      isEmpty(...args_0) {
        if (args_0.length !== 0) {
          throw new __compactRuntime.CompactError(`isEmpty: expected 0 arguments, received ${args_0.length}`);
        }
        return _descriptor_4.fromValue(__compactRuntime.queryLedgerState(context,
                                                                         partialProofData,
                                                                         [
                                                                          { dup: { n: 0 } },
                                                                          { idx: { cached: false,
                                                                                   pushPath: false,
                                                                                   path: [
                                                                                          { tag: 'value',
                                                                                            value: { value: _descriptor_15.toValue(2n),
                                                                                                     alignment: _descriptor_15.alignment() } }] } },
                                                                          'size',
                                                                          { push: { storage: false,
                                                                                    value: __compactRuntime.StateValue.newCell({ value: _descriptor_0.toValue(0n),
                                                                                                                                 alignment: _descriptor_0.alignment() }).encode() } },
                                                                          'eq',
                                                                          { popeq: { cached: true,
                                                                                     result: undefined } }]).value);
      },
      size(...args_0) {
        if (args_0.length !== 0) {
          throw new __compactRuntime.CompactError(`size: expected 0 arguments, received ${args_0.length}`);
        }
        return _descriptor_0.fromValue(__compactRuntime.queryLedgerState(context,
                                                                         partialProofData,
                                                                         [
                                                                          { dup: { n: 0 } },
                                                                          { idx: { cached: false,
                                                                                   pushPath: false,
                                                                                   path: [
                                                                                          { tag: 'value',
                                                                                            value: { value: _descriptor_15.toValue(2n),
                                                                                                     alignment: _descriptor_15.alignment() } }] } },
                                                                          'size',
                                                                          { popeq: { cached: true,
                                                                                     result: undefined } }]).value);
      },
      member(...args_0) {
        if (args_0.length !== 1) {
          throw new __compactRuntime.CompactError(`member: expected 1 argument, received ${args_0.length}`);
        }
        const key_0 = args_0[0];
        if (!(typeof (key_0) === 'string')) {
          __compactRuntime.typeError('member',
                                     'argument 1',
                                     'oracle.compact line 16 char 1',
                                     'Opaque<"string">',
                                     key_0)
        }
        return _descriptor_4.fromValue(__compactRuntime.queryLedgerState(context,
                                                                         partialProofData,
                                                                         [
                                                                          { dup: { n: 0 } },
                                                                          { idx: { cached: false,
                                                                                   pushPath: false,
                                                                                   path: [
                                                                                          { tag: 'value',
                                                                                            value: { value: _descriptor_15.toValue(2n),
                                                                                                     alignment: _descriptor_15.alignment() } }] } },
                                                                          { push: { storage: false,
                                                                                    value: __compactRuntime.StateValue.newCell({ value: _descriptor_1.toValue(key_0),
                                                                                                                                 alignment: _descriptor_1.alignment() }).encode() } },
                                                                          'member',
                                                                          { popeq: { cached: true,
                                                                                     result: undefined } }]).value);
      },
      lookup(...args_0) {
        if (args_0.length !== 1) {
          throw new __compactRuntime.CompactError(`lookup: expected 1 argument, received ${args_0.length}`);
        }
        const key_0 = args_0[0];
        if (!(typeof (key_0) === 'string')) {
          __compactRuntime.typeError('lookup',
                                     'argument 1',
                                     'oracle.compact line 16 char 1',
                                     'Opaque<"string">',
                                     key_0)
        }
        return _descriptor_3.fromValue(__compactRuntime.queryLedgerState(context,
                                                                         partialProofData,
                                                                         [
                                                                          { dup: { n: 0 } },
                                                                          { idx: { cached: false,
                                                                                   pushPath: false,
                                                                                   path: [
                                                                                          { tag: 'value',
                                                                                            value: { value: _descriptor_15.toValue(2n),
                                                                                                     alignment: _descriptor_15.alignment() } }] } },
                                                                          { idx: { cached: false,
                                                                                   pushPath: false,
                                                                                   path: [
                                                                                          { tag: 'value',
                                                                                            value: { value: _descriptor_1.toValue(key_0),
                                                                                                     alignment: _descriptor_1.alignment() } }] } },
                                                                          { popeq: { cached: false,
                                                                                     result: undefined } }]).value);
      },
      [Symbol.iterator](...args_0) {
        if (args_0.length !== 0) {
          throw new __compactRuntime.CompactError(`iter: expected 0 arguments, received ${args_0.length}`);
        }
        const self_0 = state.asArray()[2];
        return self_0.asMap().keys().map(  (key) => {    const value = self_0.asMap().get(key).asCell();    return [      _descriptor_1.fromValue(key.value),      _descriptor_3.fromValue(value.value)    ];  })[Symbol.iterator]();
      }
    },
    get max_clock_ahead_s() {
      return _descriptor_0.fromValue(__compactRuntime.queryLedgerState(context,
                                                                       partialProofData,
                                                                       [
                                                                        { dup: { n: 0 } },
                                                                        { idx: { cached: false,
                                                                                 pushPath: false,
                                                                                 path: [
                                                                                        { tag: 'value',
                                                                                          value: { value: _descriptor_15.toValue(3n),
                                                                                                   alignment: _descriptor_15.alignment() } }] } },
                                                                        { popeq: { cached: false,
                                                                                   result: undefined } }]).value);
    }
  };
}
const _emptyContext = {
  callContext: { currentQueryContext: new __compactRuntime.QueryContext(new __compactRuntime.ContractState().data, __compactRuntime.dummyContractAddress()), currentGasCost: __compactRuntime.emptyRunningCost() }
};
const _dummyContract = new Contract({ updater_secret: (...args) => undefined });
export const pureCircuits = {
  updater_commitment_of: (...args_0) => {
    if (args_0.length !== 1) {
      throw new __compactRuntime.CompactError(`updater_commitment_of: expected 1 argument (as invoked from Typescript), received ${args_0.length}`);
    }
    const secret_0 = args_0[0];
    if (!(secret_0.buffer instanceof ArrayBuffer && secret_0.BYTES_PER_ELEMENT === 1 && secret_0.length === 32)) {
      __compactRuntime.typeError('updater_commitment_of',
                                 'argument 1',
                                 'oracle.compact line 100 char 1',
                                 'Bytes<32>',
                                 secret_0)
    }
    return _dummyContract._updater_commitment_of_0(secret_0);
  }
};
export const expectedVk = {
  'accept_oracle_updater': 'e1a20d5267f10a21b8731f1d7365f75b61fd9ad1e46bee342898248d57fdd5af',
  'cancel_oracle_updater_handover': '3c7b9b37cf36d5fff1b4a838b6fd6a379004bf3476db2372476d2fd921893eaa',
  'get_value': '847fe9c9b52049e87e918fb8d136f2e0b1a0636f8cf8dda55f708d5941e7cfdd',
  'propose_oracle_updater': '8fae94bb6f6a508c51204796e4e6baa85cb69e496749f66436daa80a9b9a4162',
  'remove_value': '2dc0e9cd3f69694fceacfbe735938a4d653a902d51d62e21c1d22a54ccae5f41',
  'set_max_clock_ahead': 'a3c98d85e88c503e80f7dcd0874be4ec2e0c5bc46b782aa05b24ec3dac0b5c92',
  'set_multiple_values': 'b9c1bef051f05abb5487143030413e8a5c0afc1f35311acf44be066e8d11fe33',
  'set_value': 'e0ba3c798482f3e0d8afa188a622e63c8ebab737fb90fbf7d5ae857250a6a4cc',
};

export const circuitSignatures = {
  'get_value': {pure: false, provable: true, argumentTypes: [{tag: 'Opaque', tsType: 'string'}], resultType: {tag: 'Struct', name: 'OracleValue', elements: [{name: 'value', type: {tag: 'Uint', maxval: '340282366920938463463374607431768211455'}}, {name: 'timestamp', type: {tag: 'Uint', maxval: '340282366920938463463374607431768211455'}}]}},
  'set_value': {pure: false, provable: true, argumentTypes: [{tag: 'Opaque', tsType: 'string'}, {tag: 'Struct', name: 'OracleValue', elements: [{name: 'value', type: {tag: 'Uint', maxval: '340282366920938463463374607431768211455'}}, {name: 'timestamp', type: {tag: 'Uint', maxval: '340282366920938463463374607431768211455'}}]}, {tag: 'Uint', maxval: '18446744073709551615'}], resultType: {tag: 'Tuple', types: []}},
  'set_multiple_values': {pure: false, provable: true, argumentTypes: [{tag: 'Vector', length: 10, type: {tag: 'Tuple', types: [{tag: 'Opaque', tsType: 'string'}, {tag: 'Struct', name: 'OracleValue', elements: [{name: 'value', type: {tag: 'Uint', maxval: '340282366920938463463374607431768211455'}}, {name: 'timestamp', type: {tag: 'Uint', maxval: '340282366920938463463374607431768211455'}}]}]}}, {tag: 'Uint', maxval: '18446744073709551615'}], resultType: {tag: 'Tuple', types: []}},
  'remove_value': {pure: false, provable: true, argumentTypes: [{tag: 'Opaque', tsType: 'string'}], resultType: {tag: 'Tuple', types: []}},
  'propose_oracle_updater': {pure: false, provable: true, argumentTypes: [{tag: 'Bytes', length: 32}], resultType: {tag: 'Tuple', types: []}},
  'cancel_oracle_updater_handover': {pure: false, provable: true, argumentTypes: [], resultType: {tag: 'Tuple', types: []}},
  'accept_oracle_updater': {pure: false, provable: true, argumentTypes: [], resultType: {tag: 'Tuple', types: []}},
  'set_max_clock_ahead': {pure: false, provable: true, argumentTypes: [{tag: 'Uint', maxval: '18446744073709551615'}], resultType: {tag: 'Tuple', types: []}},
  'updater_commitment_of': {pure: true, provable: false, argumentTypes: [{tag: 'Bytes', length: 32}], resultType: {tag: 'Bytes', length: 32}},
};

export const declaredInterfaces = {};

//# sourceMappingURL=index.js.map
