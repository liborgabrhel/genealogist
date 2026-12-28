import {
  isShared,
  type LifeEventKey,
  type RecordedLifeEvent,
} from "../../data/life-events.server.ts"
import {
  type DateSpan,
  keepTogether,
  writeDateSpan,
} from "../../utils/public/date-text.ts"

/*
 * What a form says about a recorded birth or death, because its fields do not show it (12g), or because
 * the date in them cannot be true (12i).
 */

const EVENT_NAMES: Record<LifeEventKey, string> = {
  birth: "Narození",
  death: "Úmrtí",
}

/** Its own name, and whose it is too: there a correction changes it for all of them. */
export function describeRecorded(
  key: LifeEventKey,
  { coOwners, name }: RecordedLifeEvent
): string[] {
  const sentences: string[] = []
  if (name !== null) sentences.push(`Název události v archivu: „${name}“.`)
  if (coOwners.length > 0) {
    const whose =
      coOwners.length === 1
        ? `i osobě ${coOwners[0]!.name}`
        : `i těmto osobám: ${listNames(coOwners)}`
    sentences.push(
      `${EVENT_NAMES[key]} patří ${whose}. Změna data nebo místa se projeví u všech. Když smažeš datum i místo, událost se odebere jen osobě, kterou upravuješ.`
    )
  }
  return sentences
}

/** What saving does with a recorded death once the person is marked as living. */
export function describeRemoval(death: RecordedLifeEvent): string {
  const { coOwners, hasNote, hasRelated, name, unplaced } = death
  const date = keepTogether(writeDateSpan(death.date))
  const facts = death.place === null ? date : `${date}, ${death.place}`

  if (isShared(death)) {
    const rest =
      coOwners.length === 0
        ? "Událost v archivu zůstane."
        : coOwners.length === 1
          ? `Osobě ${coOwners[0]!.name} zůstane.`
          : `Těmto osobám zůstane: ${listNames(coOwners)}.`
    const [left] = [...coOwners, ...unplaced]
    return `Uložením se úmrtí této osobě odebere: ${facts}. ${rest} Úmrtí můžeš znovu připojit, když ho upravíš na časové ose osoby ${left!.name}.`
  }

  if (name === null && !hasNote && !hasRelated) {
    return `Uložením se smaže zapsané úmrtí: ${facts}. Vrátit to nepůjde.`
  }
  const extras = [name !== null && "názvem", hasNote && "poznámkou"].filter(
    (extra) => extra !== false
  )
  const whole = extras.length > 0 ? `úmrtí i s ${extras.join(" a ")}` : "úmrtí"
  const others = hasRelated
    ? " Událost zmizí i u všech osob, se kterými souvisí."
    : ""
  return `Uložením se smaže celá událost ${whole}: ${facts}.${others} Vrátit to nepůjde.`
}

/** A new date of a death that comes before the birth of somebody whose it is. */
export const writeEarlyDeath = (name: string, birth: DateSpan) =>
  `U osoby ${name} by úmrtí vycházelo dřív než narození ${keepTogether(writeDateSpan(birth))}. Zkontroluj datum úmrtí.`

/** A new date of a birth that comes after the death of somebody whose it is. */
export const writeLateBirth = (name: string, death: DateSpan) =>
  `U osoby ${name} by úmrtí ${keepTogether(writeDateSpan(death))} vycházelo dřív než narození. Zkontroluj datum narození.`

const listNames = (owners: { name: string }[]) =>
  owners.map(({ name }) => name).join(", ")