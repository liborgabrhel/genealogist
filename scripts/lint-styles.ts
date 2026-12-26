import { type RuleTester } from "oxlint/plugins-dev"

/*
 * Remix copies a rule of the server into a sheet of its own by its `cssText`. A shorthand with `var()`
 * is written there as nothing once a part of it follows in the same rule, so a text loses its size when
 * the script runs. https://github.com/remix-run/remix/pull/12598 mends it, in the first version after
 * 3.5.0: this file, its test and its lines in `.oxlintrc.json` can go with that one.
 */

/** The package gives its types no names of their own. */
type Rule = Extract<Parameters<RuleTester["run"]>[1], { create: unknown }>
type Visitor = ReturnType<Rule["create"]>
type ObjectNode = Parameters<NonNullable<Visitor["ObjectExpression"]>>[0]
type Property = Extract<ObjectNode["properties"][number], { type: "Property" }>

const SHORTHANDS = [
  "animation",
  "background",
  "border",
  "font",
  "gap",
  "inset",
  "margin",
  "padding",
  "transition",
]

/** The parts that do not begin with the name of their shorthand. */
const OTHER_PARTS: Record<string, string[]> = {
  font: ["lineHeight"],
  gap: ["columnGap", "rowGap"],
  inset: ["bottom", "left", "right", "top"],
}

/** Begin with `border` and are not a part of it. */
const NO_PARTS = /^border(\w*Radius|Collapse|Spacing)$/

const isPart = (name: string, shorthand: string) =>
  OTHER_PARTS[shorthand]?.includes(name) ||
  (new RegExp(`^${shorthand}[A-Z]`).test(name) && !NO_PARTS.test(name))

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
          if (!isPart(name, shorthand)) continue
          context.report({
            node: property,
            messageId: "lost",
            data: { part: name, shorthand },
          })
        }
        if (
          SHORTHANDS.includes(name) &&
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