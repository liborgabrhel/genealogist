/*
 * An archive as the fake app describes it. A `key` is a readable id (`anna-novakova`): it becomes
 * the row's id, so an address such as `/tree/anna-novakova` still works after the data are reset.
 */

import { type Gender } from "../data/genders.ts"
import { type RelationshipType } from "../utils/public/relationship-types.ts"

export type FakeEvent = {
  /** As somebody would write it in a form: `12. 5. 1923`, `okolo 1868`, `1940–1948`, `neznámé`. */
  date: string
  description?: string
  /** Nobody looks for its date any more. */
  isLeftUndated?: boolean
  /** Its id, where an address has to lead to it. */
  key?: string
  /** The type stands in for a missing one. */
  name?: string
  note?: string
  /** Whose event it is. */
  persons: string[]
  place?: string
  /** On whose timeline it is too. */
  related?: string[]
  /** The key of a type the app recognises, or the name of any other. */
  type: string
  /** Linked before the archive asked whose event it is. */
  unrecorded?: string[]
}

export type FakePerson = {
  birthLastName?: string
  /** Left out where only the last name is known. */
  firstName?: string
  gender?: Gender
  isAlive: boolean
  key: string
  lastName: string
  nationality?: string
  note?: string
  /** What is noted about the relationship to a parent, by the key of the parent. */
  parentNotes?: Record<string, string>
  /** The keys of the known parents. */
  parents: string[]
  professions?: string[]
  religiousAffiliation?: string
}

export type FakePhoto = {
  description?: string
  key: string
  name: string
  note?: string
  persons: string[]
  type: string | null
}

export type FakeDocument = {
  fileName: string
  key: string
  name: string
  persons: string[]
  type: string
}

export type FakeResidence = {
  buildingNumber?: string
  city: string
  coordinates?: string
  description?: string
  key: string
  name: string
  persons: string[]
  postalCode?: string
  street?: string
}

export type FakeArchive = {
  documents: FakeDocument[]
  events: FakeEvent[]
  persons: FakePerson[]
  photos: FakePhoto[]
  /** All but the parents, once each: the first key is the `type` of the last. */
  relationships: [
    person: string,
    type: RelationshipType,
    relative: string,
    note?: string,
  ][]
  residences: FakeResidence[]
}

export const EMPTY_ARCHIVE: FakeArchive = {
  documents: [],
  events: [],
  persons: [],
  photos: [],
  relationships: [],
  residences: [],
}