import { css, type Handle, on, ref } from "remix/component"

import { writeNumber } from "../../../utils/public/count-text.ts"
import { type Suggestion } from "../../../utils/public/suggestions.ts"
import {
  chosenStyle,
  listboxStyle,
  listStyle,
  menuStyle,
  noticeStyle,
  offerStyle,
  OPTION,
} from "../field-menu-style.ts"
import { hiddenTextStyle } from "../hidden-text-style.ts"
import { IconCheck } from "../icon-check/component.tsx"
import { IconPlus } from "../icon-plus/component.tsx"
import {
  SEARCH_ADVICE,
  speakUse,
  type SuggestionWords,
  UNUSED,
  writeSimilarHeading,
} from "./describe-suggestion.ts"

/** What the menu shows. Without it the menu is closed. */
export type MenuContent = {
  /** The typed text, when it can stay as a value the archive does not have. */
  keptText?: string
  /** No value has the text in it, so the rows are those it may be a typo of. */
  isNothingFound: boolean
  rows: (Suggestion & { isLikelyTypo: boolean })[]
}

type Props = {
  active: number | undefined
  /** The value the text of the field names. */
  chosen: Suggestion | undefined
  content: MenuContent | undefined
  /** The archive has some values, so there is a menu to come back to. */
  hasValues: boolean
  /** The id of the listbox, which starts those of its options. */
  id: string
  onChoose: (suggestion: Suggestion) => void
  onKeep: () => void
  onNode: (node: HTMLElement) => void
  words: SuggestionWords
}

const optionStyle = css({
  ...OPTION,
  flexWrap: "wrap",
  gap: "0 var(--space-3)",
  padding: "10px var(--space-2)",
  font: "var(--type-body)",
  "& > [data-name]": {
    flex: "1 1 0",
    minWidth: "min(100%, 12ch)",
    overflowWrap: "anywhere",
  },
  "& > [data-use]": {
    marginLeft: "auto",
    color: "var(--text-secondary)",
    font: "var(--type-hint)",
    whiteSpace: "nowrap",
  },
  '& > [data-use="doubtful"]': { color: "var(--warning-text)" },
})

/** The values of the archive, in a layer under the field (02m). It keeps the focus where it is. */
export function SuggestionsMenu(handle: Handle<Props>) {
  return () => {
    const { active, chosen, content, hasValues, id, words } = handle.props
    const { isNothingFound = false, keptText, rows = [] } = content ?? {}
    return (
      <div
        mix={[
          menuStyle,
          ref((node) => handle.props.onNode(node as HTMLElement)),
          // The field would lose the focus, and the menu closes with it.
          on("mousedown", (event) => event.preventDefault()),
        ]}
        popover="manual"
      >
        {isNothingFound && (
          <div data-notice="" mix={noticeStyle}>
            <strong>{words.notFound}</strong>
            {rows.length > 0 ? (
              <span>{writeSimilarHeading(rows.length)}</span>
            ) : (
              hasValues && <span>{SEARCH_ADVICE}</span>
            )}
          </div>
        )}
        <div
          aria-label={words.menuLabel}
          id={id}
          mix={listboxStyle}
          role="listbox"
        >
          <div
            mix={listStyle}
            role="presentation"
            // Chromium would stop at it with Tab, because it scrolls.
            tabIndex={-1}
          >
            {rows.map((row, index) => {
              const isChosen = row.name === chosen?.name
              return (
                <div
                  key={row.name}
                  aria-selected={isChosen}
                  data-is-active={index === active ? "" : undefined}
                  id={`${id}-${index}`}
                  mix={[
                    optionStyle,
                    on("click", () => handle.props.onChoose(row)),
                  ]}
                  role="option"
                >
                  <span data-name="">{row.name}</span>
                  {isChosen && (
                    <span mix={chosenStyle}>
                      <IconCheck size={14} />
                      vybráno
                    </span>
                  )}
                  <span data-use={row.isLikelyTypo ? "doubtful" : ""}>
                    {row.useCount === 0 ? (
                      UNUSED
                    ) : (
                      <>
                        <span aria-hidden="true">
                          {writeNumber(row.useCount)}×
                        </span>
                        <span mix={hiddenTextStyle}> {speakUse(row)}</span>
                      </>
                    )}
                    {row.isLikelyTypo && " · možný překlep"}
                  </span>
                </div>
              )
            })}
          </div>
          {keptText !== undefined && (
            <div mix={offerStyle} role="presentation">
              <div
                aria-selected={false}
                data-is-active={rows.length === active ? "" : undefined}
                id={`${id}-${rows.length}`}
                mix={on("click", () => handle.props.onKeep())}
                role="option"
              >
                <IconPlus />
                <span>Ponechat „{keptText}“</span>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }
}