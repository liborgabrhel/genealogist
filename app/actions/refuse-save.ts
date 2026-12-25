import { readDatabaseError } from "../data/database-error.server.ts"

/**
 * Runs a save and returns why the database refused it, for the form to come back with (02d), or
 * `undefined` once it is saved. An error that is not the database's goes on.
 *
 * @param action What did not happen, the word the sentence starts with.
 */
export async function refuseSave(
  save: () => Promise<void>,
  action: "Uložit" | "Smazat" | "Vrátit" = "Uložit"
): Promise<string | undefined> {
  try {
    await save()
    return undefined
  } catch (error) {
    const databaseError = readDatabaseError(error)
    if (databaseError === undefined) throw error
    console.error(error)
    return databaseError.kind === "busy"
      ? `${action} se nepovedlo, databázi používá jiný program.`
      : `${action} se nepovedlo. ${databaseError.code}`
  }
}