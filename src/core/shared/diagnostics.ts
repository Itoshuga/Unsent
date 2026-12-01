export interface BlockAddress {
  readonly chapterId: string;
  readonly sceneId: string;
  readonly blockId: string;
}

export interface Diagnostic {
  readonly code: string;
  readonly severity: "error" | "warning";
  readonly path: readonly (string | number)[];
  readonly address?: BlockAddress;
}

export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly diagnostics: readonly Diagnostic[] };

export function diagnostic(
  code: string,
  path: readonly (string | number)[] = [],
  address?: BlockAddress,
  severity: Diagnostic["severity"] = "error",
): Diagnostic {
  return { code, severity, path, ...(address ? { address } : {}) };
}

export class NarrativeFault extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = "NarrativeFault";
  }
}
