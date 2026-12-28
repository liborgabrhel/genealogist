import { type PersonListView } from "../../data/person-list.server.ts"
import { routes } from "../../routes.ts"
import { chooseWording, type MessageNote } from "../../utils/message.ts"
import { writeCount } from "../../utils/public/count-text.ts"
import { toSearchParams } from "./persons-view.ts"

/**
 * Says of everybody who has lost their own death that the archive does not have it any more. Nobody is
 * marked as living again by that, so each leads to the form where it can be done (15n).
 *
 * @param lineCount How many lines there are for it, two at least. The last one speaks of all who would
 * not fit.
 */
export function describeLostDeaths(
  people: { id: string; name: string }[],
  lineCount: number,
  view: PersonListView
): MessageNote[] {
  const ownLineCount = people.length > lineCount ? lineCount - 1 : people.length
  const rest = people.slice(ownLineCount)
  const notes: MessageNote[] = people
    .slice(0, ownLineCount)
    .map(({ id, name }) => ({
      text: chooseWording([
        `Osoba ${name} ${LOST_DEATH}`,
        `Tahle osoba ${LOST_DEATH}`,
      ]),
      link: {
        label: "Upravit osobu",
        path: routes.persons.edit.href(
          { personId: id },
          { searchParams: toSearchParams(view) }
        ),
        spokenLabel: `Upravit osobu: ${name}`,
      },
    }))
  if (rest.length > 0) notes.push({ text: writeRest(rest) })
  return notes
}

const LOST_DEATH = "už nemá zapsané vlastní úmrtí. Pokud žije, zapni „Žijící“."

function writeRest(people: { name: string }[]): string {
  const { length } = people
  const count = writeCount(length, ["osobu", "osoby", "osob"])
  const start = `Totéž platí pro ${length < 5 ? "další" : "dalších"} ${count}`
  const names = people.map(({ name }) => name).join(", ")
  return chooseWording([`${start}: ${names}.`, `${start}.`])
}