/** What SQLite said when it refused a query. */
export type DatabaseError = {
  /** The name and the words SQLite has for it, `SQLITE_BUSY: database is locked`. */
  code: string
  /**
   * `busy`: another program holds the file. `lost`: the file cannot be opened or read. `unusable`:
   * the file is damaged, full or read-only. `other`: the query is wrong, not the file.
   */
  kind: "busy" | "lost" | "unusable" | "other"
}

/** The primary result codes, https://sqlite.org/rescode.html. */
const RESULT_CODES: Record<
  number,
  { kind: DatabaseError["kind"]; name: string }
> = {
  1: { kind: "other", name: "SQLITE_ERROR" },
  2: { kind: "other", name: "SQLITE_INTERNAL" },
  3: { kind: "unusable", name: "SQLITE_PERM" },
  4: { kind: "other", name: "SQLITE_ABORT" },
  5: { kind: "busy", name: "SQLITE_BUSY" },
  6: { kind: "busy", name: "SQLITE_LOCKED" },
  7: { kind: "other", name: "SQLITE_NOMEM" },
  8: { kind: "unusable", name: "SQLITE_READONLY" },
  9: { kind: "other", name: "SQLITE_INTERRUPT" },
  10: { kind: "lost", name: "SQLITE_IOERR" },
  11: { kind: "unusable", name: "SQLITE_CORRUPT" },
  13: { kind: "unusable", name: "SQLITE_FULL" },
  14: { kind: "lost", name: "SQLITE_CANTOPEN" },
  15: { kind: "busy", name: "SQLITE_PROTOCOL" },
  17: { kind: "other", name: "SQLITE_SCHEMA" },
  18: { kind: "other", name: "SQLITE_TOOBIG" },
  19: { kind: "other", name: "SQLITE_CONSTRAINT" },
  20: { kind: "other", name: "SQLITE_MISMATCH" },
  21: { kind: "other", name: "SQLITE_MISUSE" },
  26: { kind: "unusable", name: "SQLITE_NOTADB" },
}

/** Finds what SQLite said under the error of a query; `undefined` when it is not SQLite's. */
export function readDatabaseError(error: unknown): DatabaseError | undefined {
  // The query builder wraps the error of `node:sqlite` in its own.
  let current = error
  while (current instanceof Error) {
    const { errcode } = current as { errcode?: unknown }
    if (typeof errcode === "number") {
      // The low byte is the primary code, the rest says more about it.
      const { kind, name } = RESULT_CODES[errcode & 0xff] ?? {
        kind: "other",
        name: `SQLITE_${errcode}`,
      }
      return { code: `${name}: ${current.message}`, kind }
    }
    current = current.cause
  }
  return undefined
}