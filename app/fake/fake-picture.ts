import { crc32, deflateSync } from "node:zlib"

const WIDTH = 480
const HEIGHT = 360
const STRIPE = 24
const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

/** A PNG in place of a scan: diagonal stripes in sepia, a shade of its own for each seed. */
export function drawFakePicture(seed: number): Uint8Array<ArrayBuffer> {
  const shade = (seed * 37) % 60
  const light = [222 - shade, 205 - shade, 178 - shade]
  const dark = [198 - shade, 178 - shade, 148 - shade]

  // Every row of a PNG starts with a byte for its filter, zero for none.
  const rows = Buffer.alloc(HEIGHT * (1 + WIDTH * 3))
  let offset = 0
  for (let row = 0; row < HEIGHT; row += 1) {
    offset += 1
    for (let column = 0; column < WIDTH; column += 1) {
      const isLight = Math.floor((row + column) / STRIPE) % 2 === 0
      rows.set(isLight ? light : dark, offset)
      offset += 3
    }
  }

  const header = Buffer.alloc(13)
  header.writeUInt32BE(WIDTH, 0)
  header.writeUInt32BE(HEIGHT, 4)
  header.set([8, 2], 8) // 8 bits a channel, red, green and blue

  return Uint8Array.from(
    Buffer.concat([
      SIGNATURE,
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(rows)),
      chunk("IEND", Buffer.alloc(0)),
    ])
  )
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data])
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, checksum])
}