import { createHash } from "node:crypto"

/**
 * A hash of the address a form was sent to and of everything in it, the content of its files too. Two
 * submissions with the same one say the same.
 */
export async function readFormFingerprint(
  url: URL,
  formData: FormData
): Promise<string> {
  const hash = createHash("sha256")
  // Each part is JSON or has its length in the JSON before it, so no two forms run into one text.
  hash.update(JSON.stringify(url.pathname + url.search))
  for (const [name, value] of formData) {
    if (typeof value === "string") {
      hash.update(JSON.stringify([name, value]))
      continue
    }
    hash.update(JSON.stringify([name, value.name, value.type, value.size]))
    hash.update(await value.bytes())
  }
  return hash.digest("hex")
}