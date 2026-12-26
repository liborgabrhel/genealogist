import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { describeDate } from "./describe-date.ts"
import { readDateSpan } from "./public/date-text.ts"

const describeText = (text: string) => describeDate(readDateSpan(text)!)

describe("the description of a date", () => {
  it("is the date alone when it is known, however little of it", () => {
    for (const text of ["12. 5. 1923", "9. 1940", "1931", "okolo 1868"]) {
      assert.deepEqual(describeText(text), {
        text: text.replaceAll(" ", "\u00A0"),
      })
    }
    assert.deepEqual(describeText("neznámé"), { text: "datum\u00A0neznámé" })
  })

  it("breaks a span only after its dash", () => {
    assert.deepEqual(describeText("12. 10. 1930 – 24. 11. 1936"), {
      text: "12.\u00A010.\u00A01930\u00A0– 24.\u00A011.\u00A01936",
    })
    assert.deepEqual(describeText("1940–1948"), { text: "1940–1948" })
  })

  it("says in a word that the year only sorts it", () => {
    assert.deepEqual(describeText("1957?"), {
      text: "1957?",
      doubt: "odhad pro řazení",
      spoken: "datum neznámé, odhad pro řazení 1957",
    })
  })

  it("says which side of a span nobody knows", () => {
    assert.deepEqual(describeText("1940–?"), {
      text: "1940–?",
      doubt: "konec neznámý",
      spoken: "začátek 1940, konec neznámý",
    })
    assert.deepEqual(describeText("1938?–1948"), {
      text: "1938?–1948",
      doubt: "začátek neznámý",
      spoken: "začátek neznámý, odhad pro řazení 1938, konec 1948",
    })
    assert.equal(describeText("1938?–1948?").doubt, "odhad pro řazení")
  })
})