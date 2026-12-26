import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type PersonLife } from "../../data/person-lives.server.ts"
import { type PartialDate } from "../../utils/public/date-text.ts"
import { writeNodeYears } from "./node-years.ts"

const about = (year: number): PartialDate => ({ precision: "around", year })
const only = (year: number): PartialDate => ({ precision: "year", year })
const unknown = (year?: number): PartialDate => ({ precision: "unknown", year })

const event = (start: PartialDate, end: PartialDate | null = null) => ({
  date: { start, end },
  place: null,
})

const living = (birth: PersonLife["birth"]): PersonLife => ({
  birth,
  death: null,
  state: { kind: "living" },
})

const deceased = (
  birth: PersonLife["birth"],
  death: PersonLife["death"]
): PersonLife => ({
  birth,
  death,
  state: { kind: "deceased", age: null, isUndated: false },
})

const read = (life: PersonLife) => {
  const { text, ...rest } = writeNodeYears(life)
  return { ...rest, text: text.replaceAll("\u00A0", " ") }
}

describe("the years in the tree", () => {
  it("say in a word who lives", () => {
    assert.deepEqual(read(living(event(only(1962)))), {
      text: "1962 · žijící",
      spoken: "žijící, narození 1962",
      isIncomplete: false,
      isLong: false,
    })
  })

  it("have a question mark for a living person without a year", () => {
    const { isIncomplete, spoken, text } = read(living(null))

    assert.equal(text, "? · žijící")
    assert.equal(spoken, "žijící, rok narození neznámý")
    assert.equal(isIncomplete, true)
    assert.equal(read(living(event(unknown(1938)))).text, "1938? · žijící")
  })

  it("are those of the list for the deceased", () => {
    assert.equal(
      read(deceased(event(only(1934)), event(only(2019)))).text,
      "1934–2019"
    )
    assert.equal(read(deceased(event(only(1939)), null)).text, "1939–?")
  })

  it("are a word when neither is known", () => {
    const { isIncomplete, spoken, text } = read(deceased(null, null))

    assert.equal(text, "datum neznámé")
    assert.equal(spoken, "rok narození neznámý, rok úmrtí neznámý")
    assert.equal(isIncomplete, true)
    // Something else may be known of the birth, such as the place.
    assert.equal(
      read(deceased(event(unknown()), event(unknown()))).text,
      "datum neznámé"
    )
    assert.equal(read(deceased(event(unknown()), null)).text, "datum neznámé")
  })

  it("take two lines when they are longer than 17 characters", () => {
    const short = read(deceased(event(about(1868)), event(only(1931))))
    assert.equal(short.text, "okolo 1868 – 1931")
    assert.equal(short.isLong, false)

    const long = read(living(event(about(1868))))
    assert.equal(long.text, "okolo 1868 · žijící")
    assert.equal(long.isLong, true)
  })
})