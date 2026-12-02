import type * as __compactRuntime from '@midnight-ntwrk/compact-runtime';

export type OracleValue = { value: bigint; timestamp: bigint };

export type Witnesses<PS> = {
  updater_secret(context: __compactRuntime.WitnessContext<Ledger, PS>): [PS, Uint8Array];
}

export type ImpureCircuits<PS> = {
  get_value(context: __compactRuntime.CircuitContext<PS>, key_0: string): Promise<__compactRuntime.CircuitResults<PS, OracleValue>>;
  set_value(context: __compactRuntime.CircuitContext<PS>,
            key_0: string,
            value_0: OracleValue): Promise<__compactRuntime.CircuitResults<PS, []>>;
  set_multiple_values(context: __compactRuntime.CircuitContext<PS>,
                      batch_0: [string, OracleValue][]): Promise<__compactRuntime.CircuitResults<PS, []>>;
  change_oracle_updater(context: __compactRuntime.CircuitContext<PS>,
                        new_commitment_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
}

export type ProvableCircuits<PS> = {
  get_value(context: __compactRuntime.CircuitContext<PS>, key_0: string): Promise<__compactRuntime.CircuitResults<PS, OracleValue>>;
  set_value(context: __compactRuntime.CircuitContext<PS>,
            key_0: string,
            value_0: OracleValue): Promise<__compactRuntime.CircuitResults<PS, []>>;
  set_multiple_values(context: __compactRuntime.CircuitContext<PS>,
                      batch_0: [string, OracleValue][]): Promise<__compactRuntime.CircuitResults<PS, []>>;
  change_oracle_updater(context: __compactRuntime.CircuitContext<PS>,
                        new_commitment_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
}

export type PureCircuits = {
  updater_commitment_of(secret_0: Uint8Array): Uint8Array;
}

export type Circuits<PS> = {
  get_value(context: __compactRuntime.CircuitContext<PS>, key_0: string): Promise<__compactRuntime.CircuitResults<PS, OracleValue>>;
  set_value(context: __compactRuntime.CircuitContext<PS>,
            key_0: string,
            value_0: OracleValue): Promise<__compactRuntime.CircuitResults<PS, []>>;
  set_multiple_values(context: __compactRuntime.CircuitContext<PS>,
                      batch_0: [string, OracleValue][]): Promise<__compactRuntime.CircuitResults<PS, []>>;
  change_oracle_updater(context: __compactRuntime.CircuitContext<PS>,
                        new_commitment_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, []>>;
  updater_commitment_of(context: __compactRuntime.CircuitContext<PS>,
                        secret_0: Uint8Array): Promise<__compactRuntime.CircuitResults<PS, Uint8Array>>;
}

export type Ledger = {
  readonly updater_commitment: Uint8Array;
  values: {
    isEmpty(): boolean;
    size(): bigint;
    member(key_0: string): boolean;
    lookup(key_0: string): OracleValue;
    [Symbol.iterator](): Iterator<[string, OracleValue]>
  };
}

export declare class Contract<PS = any, W extends Witnesses<PS> = Witnesses<PS>> {
  witnesses: W;
  circuits: Circuits<PS>;
  impureCircuits: ImpureCircuits<PS>;
  provableCircuits: ProvableCircuits<PS>;
  constructor(witnesses: W);
  initialState(context: __compactRuntime.ConstructorContext<PS>,
               commitment_0: Uint8Array): Promise<__compactRuntime.ConstructorResult<PS>>;
}

export declare function ledger(state: __compactRuntime.StateValue | __compactRuntime.ChargedState): Ledger;
export declare const pureCircuits: PureCircuits;
export declare const expectedVk: Record<string, string>;
export declare const circuitSignatures: __compactRuntime.CircuitSignatures;
export declare const declaredInterfaces: __compactRuntime.DeclaredInterfaces;
