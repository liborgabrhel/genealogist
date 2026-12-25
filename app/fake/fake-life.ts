import { type FakeEvent } from "./fake-archive.ts"

/** The birth of one person, in the town most of the family is from. */
export function birth(
  person: string,
  date: string,
  place = "Kutná Hora"
): FakeEvent {
  return { date, persons: [person], place, type: "birth" }
}

export function death(
  person: string,
  date: string,
  place = "Kutná Hora"
): FakeEvent {
  return { date, persons: [person], place, type: "death" }
}