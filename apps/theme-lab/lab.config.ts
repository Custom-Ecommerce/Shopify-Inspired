/**
 * The ONE switch of the Theme Lab's data (S11-B4, EP-35.US03.T02). "mock": the seeded fake catalogue on the storefront-data mock transport (no network,
 * no database, no secrets). "remote": the real storefront-data remote transport against a seller backend, switched on in S11-B9 only. Changing this
 * value changes no theme code: themes receive the same view-model props from the same loaders either way.
 */
export type LabDataSource = "mock" | "remote";

export const LAB_DATA_SOURCE: LabDataSource = "mock";

/** The fixed seed of the fake data: the same catalogue on every run and every machine. */
export const LAB_SEED = 20261128;

/** Used only when LAB_DATA_SOURCE is "remote" (S11-B9). A local seller backend and a throwaway store; no secret lives here. */
export const LAB_REMOTE = {
  baseUrl: "http://localhost:4001",
  storeId: "",
} as const;
