import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import {
  EMPTY_ARCHIVE,
  type FakeArchive,
  type FakePerson,
} from "../../fake/fake-archive.ts"
import { createFakeGenealogist } from "../../fake/fake-genealogist.server.ts"
import { createLargeArchive } from "../../fake/large-archive.ts"
import { MARRIED_PAIR } from "../../fake/married-pair.ts"
import { NOVOTNY_FAMILY } from "../../fake/novotny-family.ts"

const JANA: FakePerson = {
  key: "jana",
  firstName: "Jana",
  isAlive: true,
  lastName: "Zkušební",
  parents: [],
}

describe("the page of the events", () => {
  const readPage = async (archive: FakeArchive, search = "") => {
    const app = await createFakeGenealogist(archive, "test")
    const address = new URL(`/events${search}`, "http://localhost")
    const response = await app.fetch(
      new Request(address, { headers: { Accept: "text/html" } })
    )
    const page = await response.text()
    app.close()
    assert.equal(response.status, 200)
    return page.slice(page.indexOf("<main")).replaceAll("&amp;", "&")
  }

  /** Both pages the family has. */
  const readFamily = async () =>
    (await readPage(NOVOTNY_FAMILY)) +
    (await readPage(NOVOTNY_FAMILY, "?page=2"))

  /** What is read on it, each piece of text apart by a bar. */
  const readText = (page: string) =>
    page
      .replaceAll(/<[^>]*>/g, "|")
      .replaceAll(/\|[|\s]*/g, "|")
      .replaceAll("\u00A0", " ")

  /** The whole card with the text, from the start of its entry to the end. */
  const readCard = (page: string, text: string) =>
    page
      .split(/(?=<li)/)
      .slice(1)
      .find((card) => readText(card).includes(text))!

  it("says when, what, where and whose each event was", async () => {
    const text = readText(await readFamily())

    for (const part of [
      "|12. 5. 1923|Sňatek: |Marie Novotná|, |Josef Novotný|Kutná Hora, sv. Jakub|",
      "|3. 2. 1875|Narození dvojčat Malých|Narození · Křesetice|Čí je to událost:|Rozálie Malá|, |Alois Malý|",
      "|9. 1916|Padl na frontě|Úmrtí · Halič|Čí je to událost:|Alois Malý|S kým jen souvisí:|Terezie Novotná|Poznámka:|Podle zápisu",
    ]) {
      assert.ok(text.includes(part), part)
    }
  })

  it("has a word for what nobody knows", async () => {
    const page = await readFamily()
    const text = readText(page)

    for (const part of [
      "|1957?|datum neznámé, odhad pro řazení 1957|odhad pro řazení|Sňatek: |",
      "|1898|Stěhování|Sedlec · neuvedeno, čí je to událost|S kým jen souvisí:|",
      "|Rodinný sraz v Křeseticích|Setkání · Křesetice · neuvedeno, čí je to událost|Bez zařazení:|",
    ]) {
      assert.ok(text.includes(part), part)
    }
    assert.match(readCard(page, "Rodinný sraz"), /data-role="unstated"/)
    assert.match(readCard(page, "|1898|"), /data-role="related"/)
    assert.match(readCard(page, "|1957?|"), /data-role="own"/)
  })

  it("tells a person without a first name by their role and leads to them", async () => {
    const page = await readFamily()
    assert.match(
      page,
      /<a href="\/persons\/maly">Malý \(otec osoby [^<]*\)<\/a>/
    )
  })

  it("counts the events and says between which years they are", async () => {
    const write = (...dates: string[]) =>
      readPage({
        ...EMPTY_ARCHIVE,
        events: dates.map((date) => ({
          date,
          persons: ["jana"],
          type: "Sraz",
        })),
        persons: [JANA],
      })
    const readCounts = async (...dates: string[]) =>
      /\|(\d+ událost[^|]*)\|([^|]*)/.exec(readText(await write(...dates)))!

    assert.equal(
      (await readCounts("1849", "2024"))[1],
      "2 události · 1849–2024"
    )
    assert.equal((await readCounts("neznámé"))[1], "1 událost")
    assert.equal((await readCounts("1923?"))[2], "1923?")
  })

  it("folds the persons past the third, also those the title leaves out", async () => {
    const first = await readPage(createLargeArchive())
    const moving = readText(readCard(first, "Stěhování"))
    assert.match(
      moving,
      /\|Stěhování: \|[^|]*\|, \|[^|]*\|, \|[^|]*\|a 2 další\|Čáslav\|Čí je to událost:\|/
    )
    assert.match(moving, /\|a 2 další\|osoby\|/)

    const reunion = readCard(first, "Rodinný sraz")
    assert.match(readText(reunion), /\|a 17 dalších\|osob\|/)
    assert.equal(reunion.match(/<a [^>]*href="\/persons\//g)!.length, 20)
  })

  it("says that nobody is linked to an event", async () => {
    const page = await readPage(createLargeArchive())
    assert.ok(
      readText(page).includes("|místo neuvedeno · bez připojených osob|")
    )
  })

  it("has the page of the address, and the last one past the end", async () => {
    const archive = createLargeArchive()
    const second = readText(await readPage(archive, "?page=2"))
    const pageCount = Number(/\|Strana 2 z (\d+)\|/.exec(second)![1])
    assert.ok(second.includes(`|51–100 z ${archive.events.length}|`))

    const last = readText(await readPage(archive, "?page=999"))
    assert.ok(last.includes(`|Strana ${pageCount} z ${pageCount}|`))
    assert.ok(!readText(await readPage(MARRIED_PAIR)).includes("Strana"))
  })

  it("leads an archive without persons to the first one", async () => {
    const page = await readPage(EMPTY_ARCHIVE)
    assert.match(page, /Zatím tu nejsou žádné události/)
    assert.match(page, /<a href="\/persons\/add-person"/)

    const withPerson = await readPage({ ...EMPTY_ARCHIVE, persons: [JANA] })
    assert.match(withPerson, /Zatím tu nejsou žádné události/)
    assert.doesNotMatch(withPerson, /Nejdřív přidej osobu/)
  })
})