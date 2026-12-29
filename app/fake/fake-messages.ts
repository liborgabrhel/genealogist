import {
  writeDeletedEvent,
  writeEventRestoration,
} from "../actions/persons/event-deletion-sentences.ts"
import { DEFAULT_EVENTS_VIEW } from "../actions/events/events-view.ts"
import {
  writeEventPage,
  writeFilteredEvent,
} from "../actions/persons/event-page-note.ts"
import { describeLostDeaths } from "../actions/persons/lost-death-notes.ts"
import {
  DEFAULT_VIEW,
  hrefToRestoration,
} from "../actions/persons/persons-view.ts"
import { writeRelationshipRestoration } from "../actions/persons/relationship-deletion-sentences.ts"
import { writeRestoration } from "../actions/persons/restoration-sentences.ts"
import { type Restoration } from "../data/person-deletion.server.ts"
import { routes } from "../routes.ts"
import { type Message } from "../utils/message.ts"

/** Shaped as an id of the app, and nobody's. */
export const MISSING_ID = "cm5xq2v8k0000356oh1zt904"

const WHOLE_JOSEF: Restoration = {
  person: { id: "josef-novotny", first_name: "Josef", last_name: "Novotný" },
  missingRelationships: 0,
  missingRelatives: [],
  unnamedRelatives: 0,
  clashingRelatives: [],
  missingLinks: 0,
  hasClashingLinks: false,
}

/** What the app says after an action, for the page of controls. */
export const MESSAGES = [
  {
    key: "saved",
    label: "Saved",
    message: {
      text: "Uloženo — 3 změny v osobě Anna Nováková",
      tone: "info",
    },
  },
  {
    key: "deleted",
    label: "Deleted, with a way back",
    message: {
      action: {
        label: "Vrátit",
        path: routes.persons.restore.href({ changeId: MISSING_ID }),
      },
      text: "Smazáno — osoba Josef Novotný",
      tone: "success",
    },
  },
  {
    key: "restored",
    label: "Brought back, but not whole",
    message: writeRestoration(
      {
        ...WHOLE_JOSEF,
        missingRelationships: 2,
        missingRelatives: [
          { first_name: "Marie", last_name: "Novotná" },
          { first_name: "Karel", last_name: "Novotný" },
        ],
        missingLinks: 1,
      },
      DEFAULT_VIEW
    ),
  },
  {
    key: "clashed",
    label: "Brought back, without a relationship that would close a circle",
    message: writeRestoration(
      {
        ...WHOLE_JOSEF,
        clashingRelatives: [
          {
            id: "petr-novak",
            first_name: "Petr",
            last_name: "Novák",
            type: "child",
          },
        ],
      },
      DEFAULT_VIEW
    ),
  },
  {
    key: "refused",
    label: "A relationship that does not come back",
    message: writeRelationshipRestoration(
      {
        id: MISSING_ID,
        missingIds: [],
        note: null,
        outcome: "circle",
        people: new Map([
          [
            "josef-novotny",
            { first_name: "Josef", gender: "male", last_name: "Novotný" },
          ],
          [
            "anna-novakova",
            { first_name: "Anna", gender: "female", last_name: "Nováková" },
          ],
        ]),
        personId: "anna-novakova",
        relativeId: "josef-novotny",
        type: "parent",
      },
      hrefToRestoration(MISSING_ID, "anna-novakova", DEFAULT_VIEW)
    ),
  },
  {
    key: "event-deleted",
    label: "An event that was somebody's death, with a way back",
    message: {
      action: {
        label: "Vrátit",
        path: routes.persons.restoreEvent.href({
          changeId: MISSING_ID,
          personId: "alois-maly",
        }),
      },
      notes: describeLostDeaths(
        [{ id: "alois-maly", name: "Alois Malý" }],
        3,
        DEFAULT_VIEW
      ),
      text: writeDeletedEvent({
        name: "Padl na frontě",
        owners: [{ id: "alois-maly", name: "Alois Malý" }],
        typeName: "Úmrtí",
      }),
      tone: "success",
    },
  },
  {
    key: "event-left-undated",
    label: "Left an event without a date",
    message: {
      action: {
        label: "Označit k dohledání",
        path: routes.events.askForDate.href({ eventId: MISSING_ID }),
      },
      text: "Datum ponecháno neznámé — Odchod do Vídně za prací",
      tone: "info",
    },
  },
  {
    key: "event-moved",
    label: "Corrected, an event that is on another page of the events now",
    message: {
      notes: [
        writeEventPage(
          "slavnost",
          { name: "Slavnost", owners: [], typeName: "Sraz" },
          { page: 7, pageCount: 13 },
          DEFAULT_EVENTS_VIEW,
          "Teď je"
        ),
      ],
      text: "Uloženo — Slavnost",
      tone: "info",
    },
  },
  {
    key: "event-filtered",
    label: "Corrected, an event the filter leaves out now",
    message: {
      notes: [
        writeFilteredEvent(
          "slavnost",
          { name: "Slavnost", owners: [], typeName: "Sraz" },
          DEFAULT_EVENTS_VIEW,
          "Teď je"
        ),
      ],
      text: "Uloženo — Slavnost",
      tone: "info",
    },
  },
  {
    key: "event-restored",
    label: "Brought back, an event without two of its persons",
    message: writeEventRestoration(
      {
        event: {
          name: "Rodinný sraz v Křeseticích",
          owners: [],
          typeKey: null,
          typeName: "Setkání",
          place: null,
        },
        eventId: "rodinny-sraz",
        linkedIds: ["terezie-novotna"],
        missing: { count: 2, names: ["Vojtěch Novotný", "Helena Novotná"] },
        outcome: "returned",
      },
      "/"
    ),
  },
  {
    key: "event-refused",
    label: "An event that does not come back",
    message: writeEventRestoration(
      {
        eventId: "autonehoda",
        key: "death",
        linkedIds: ["karel-maly", "rozalie-mala"],
        living: ["Rozálie Malá"],
        outcome: "refused",
        repeated: ["Karel Malý"],
      },
      routes.persons.restoreEvent.href({
        changeId: MISSING_ID,
        personId: "karel-maly",
      })
    ),
  },
  {
    key: "failed",
    label: "Failed",
    message: {
      text: "Nahrání selhalo — soubor je větší než 50 MB",
      tone: "danger",
    },
  },
] as const satisfies readonly { key: string; label: string; message: Message }[]