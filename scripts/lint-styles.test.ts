import { RuleTester } from "oxlint/plugins-dev"
import { describe, it } from "remix/test"

import lintStyles from "./lint-styles.ts"

RuleTester.describe = describe
RuleTester.it = it

const lost = (shorthand: string, part: string) => [
  { messageId: "lost", data: { part, shorthand } },
]

new RuleTester().run(
  "no-part-after-variable",
  lintStyles.rules["no-part-after-variable"],
  {
    valid: [
      // Written out in full by `cssText`.
      'css({ font: "600 1rem serif", fontWeight: 400 })',
      // The shorthand wins over what comes before it.
      'css({ fontWeight: 400, font: "var(--type-hint)" })',
      // A rule of its own.
      'css({ font: "var(--type-hint)", "& > b": { fontWeight: 600 } })',
      'css({ border: "1px solid var(--line)", borderRadius: "4px" })',
      // Not a part of it, whatever its name says.
      'css({ outline: "3px solid var(--focus-ring)", outlineOffset: "1px" })',
      'css({ padding: "var(--space-1)", paddingInline: 0 })',
    ],
    invalid: [
      {
        code: 'css({ font: "var(--type-hint)", fontVariantNumeric: "tabular-nums" })',
        errors: lost("font", "fontVariantNumeric"),
      },
      {
        code: 'css({ "& b": { font: "var(--type-hint)", color: "red", lineHeight: 1 } })',
        errors: lost("font", "lineHeight"),
      },
      {
        code: "css({ padding: `0 var(--space-${size})`, paddingTop: 0 })",
        errors: lost("padding", "paddingTop"),
      },
      {
        code: 'css({ inset: "var(--space-1)", top: 0 })',
        errors: lost("inset", "top"),
      },
      {
        code: 'css({ border: "1px solid var(--line)", borderTopWidth: 0 })',
        errors: lost("border", "borderTopWidth"),
      },
      {
        code: 'css({ borderRadius: "var(--radius-card)", borderTopLeftRadius: 0 })',
        errors: lost("borderRadius", "borderTopLeftRadius"),
      },
    ],
  }
)