import { type RuleTester } from "oxlint/plugins-dev"

/*
 * Remix copies a rule of the server into a sheet of its own by its `cssText`. A shorthand with `var()`
 * is written there as nothing once a part of it follows in the same rule, so a text loses its size when
 * the script runs. https://github.com/remix-run/remix/pull/12598 mends it, in the first version after
 * 3.5.0: this file, its test and its lines in `.oxlintrc.json` can go with that one.
 *
 * It reads what is written in one object. A part that comes in by a spread, and a `var()` that comes from
 * a constant, are not seen.
 */

/** The package gives its types no names of their own. */
type Rule = Extract<Parameters<RuleTester["run"]>[1], { create: unknown }>
type Visitor = ReturnType<Rule["create"]>
type ObjectNode = Parameters<NonNullable<Visitor["ObjectExpression"]>>[0]
type Property = Extract<ObjectNode["properties"][number], { type: "Property" }>

/** The shorthands a style of the app is likely to use, with the parts that empty them. */
const PARTS = new Map([
  ["animation", /^animation(?!Composition|Trigger)[A-Z]/],
  ["background", /^background(?!BlendMode)[A-Z]/],
  ["border", /^border((Top|Right|Bottom|Left)?(Color|Style|Width)?|Image\w*)$/],
  ["borderColor", /^border(Top|Right|Bottom|Left)(Color)?$/],
  ["borderRadius", /^border(Top|Bottom)(Left|Right)Radius$/],
  ["borderWidth", /^border(Top|Right|Bottom|Left)(Width)?$/],
  ["font", /^(font(?!Palette|Synthesis)[A-Z]|lineHeight$)/],
  ["gap", /^(column|row)Gap$/],
  ["inset", /^(top|right|bottom|left)$/],
  ["margin", /^margin(Top|Right|Bottom|Left)$/],
  ["outline", /^outline(Color|Style|Width)$/],
  ["padding", /^padding(Top|Right|Bottom|Left)$/],
  ["transition", /^transition[A-Z]/],
])

const readName = ({ computed, key }: Property) => {
  if (key.type === "Identifier" && !computed) return key.name
  return key.type === "Literal" ? String(key.value) : ""
}

const noPartAfterVariable: Rule = {
  meta: {
    type: "problem",
    messages: {
      lost: "`{{shorthand}}` from a property is lost beside `{{part}}` once the script runs. Give the whole value a property of its own, or write each part apart.",
    },
  },
  create: (context) => ({
    ObjectExpression(node) {
      const shorthands: string[] = []
      for (const property of node.properties) {
        if (property.type !== "Property") continue
        const name = readName(property)
        for (const shorthand of shorthands) {
          if (!PARTS.get(shorthand)!.test(name)) continue
          context.report({
            node: property,
            messageId: "lost",
            data: { part: name, shorthand },
          })
        }
        if (
          PARTS.has(name) &&
          context.sourceCode.getText(property.value).includes("var(")
        ) {
          shorthands.push(name)
        }
      }
    },
  }),
}

export default {
  meta: { name: "styles" },
  rules: { "no-part-after-variable": noPartAfterVariable },
}