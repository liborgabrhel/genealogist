import * as assert from "remix/assert"
import { describe, it } from "remix/test"

import { type Message, readMessage, toMessageCookie } from "./message.ts"

function requestWith(cookie: string) {
  return new Request("http://localhost/", { headers: { Cookie: cookie } })
}

/** What the browser would send back after it was given the message. */
function carry(message: Message) {
  const [cookie = ""] = toMessageCookie(message).split(";")
  return readMessage(requestWith(cookie))
}

function readRaw(value: unknown) {
  const text = encodeURIComponent(JSON.stringify(value))
  return readMessage(requestWith(`genealogist-message=${text}`))
}

describe("a message for the next page", () => {
  it("comes back whole from its cookie", () => {
    const message: Message = {
      action: { label: "Vrátit", path: "/persons" },
      page: "/persons",
      text: 'Žluťoučký; "kůň", 100 %',
      tone: "success",
    }

    assert.deepEqual(carry(message), message)
    assert.match(
      toMessageCookie(message),
      /; HttpOnly; Max-Age=60; Path=\/; SameSite=Lax$/
    )
  })

  it("is cut to a length that a cookie holds", () => {
    const text = carry({ text: "😀".repeat(500), tone: "info" })?.text ?? ""

    assert.equal([...text].length, 200)
    assert.ok(text.endsWith("😀…"))
    assert.ok(
      toMessageCookie({ text: "😀".repeat(500), tone: "info" }).length < 4096
    )
  })

  it("carries what follows from it, as much as a cookie holds", () => {
    const link = {
      label: "Upravit osobu",
      path: "/persons",
      spokenLabel: "Upravit osobu: Eva",
    }
    const notes = [{ text: "První." }, { link, text: "Druhá." }]
    assert.deepEqual(
      carry({ notes, text: "Uloženo", tone: "info" })?.notes,
      notes
    )

    const long = ["1", "2", "3"].map((number) => ({
      text: number + "ě".repeat(199),
    }))
    const message: Message = {
      notes: long,
      text: "ě".repeat(100),
      tone: "info",
    }
    assert.ok(toMessageCookie(message).split(";")[0]!.length < 4096)
    assert.deepEqual(carry(message)?.notes, long.slice(0, 2))
    assert.equal(carry(message)?.text, message.text)
  })

  it("keeps the text of a note whose link leads to another server", () => {
    const link = {
      label: "Upravit",
      path: "//elsewhere.test",
      spokenLabel: "Upravit: Eva",
    }
    const message = readRaw({
      notes: [{ link, text: "Druhá." }, 7, { text: "" }],
      text: "Uloženo",
      tone: "info",
    })
    assert.deepEqual(message?.notes, [{ text: "Druhá." }])
  })

  it("is ignored when it is none of ours", () => {
    assert.equal(readMessage(requestWith("other=1")), undefined)
    assert.equal(
      readMessage(requestWith("genealogist-message=%E0%A4%A")),
      undefined
    )
    for (const value of [null, "text", {}, { text: "", tone: "info" }]) {
      assert.equal(readRaw(value), undefined)
    }
    assert.equal(readRaw({ text: "Uloženo", tone: "loud" }), undefined)
  })

  it("offers no action that leads to another server", () => {
    for (const path of [
      "https://elsewhere.test",
      "//elsewhere.test",
      "/\\elsewhere.test",
      "/\t/elsewhere.test",
      "/\n\\elsewhere.test",
      "/.//elsewhere.test",
      7,
    ]) {
      const action = { label: "Vrátit", path }
      const message = readRaw({ action, text: "Smazáno", tone: "info" })

      assert.equal(message?.text, "Smazáno")
      assert.equal(message?.action, undefined)
    }
  })
})