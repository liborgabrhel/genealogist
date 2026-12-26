import { readFileSync } from "node:fs"

import * as assert from "remix/assert"
import { it } from "remix/test"

/* `saveExact` in pnpm-workspace.yaml makes `pnpm add` write an exact version. This finds a range
   written by hand, by which two computers could install two different versions. */
it("package.json names every dependency by its exact version", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8")
  )
  const ranges = [
    "dependencies",
    "devDependencies",
    "optionalDependencies",
    "peerDependencies",
  ]
    .flatMap((group) => Object.entries<string>(manifest[group] ?? {}))
    .filter(([, version]) => !/^\d+\.\d+\.\d+(-[\w.-]+)?$/.test(version))

  assert.deepEqual(ranges, [])
})