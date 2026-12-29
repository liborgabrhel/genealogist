import { css, type Handle } from "remix/component"

import { FoldedText } from "../../ui/folded-text/component.tsx"
import { IconChevronDown } from "../../ui/public/icon-chevron-down/component.tsx"
import { NEW_PERSON_LABEL } from "./public/relative-sentences.ts"

type Props = {
  /** Whose relationship it is. */
  personName: string
  /** Who the other person is, once the relationship is in the archive. */
  relative?: {
    name: string
    /** They are written down as a sibling, so that goes once the parents are recorded. */
    written?: { hasNote: boolean }
  }
}

const adviceStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-2)",
  marginTop: "var(--space-2)",
  paddingLeft: "10px",
  borderLeft: "2px solid var(--border-strong)",
  "& p": { margin: 0 },
  "& ul": {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: "var(--space-2)",
    margin: 0,
    paddingLeft: "18px",
  },
})

/**
 * What to record instead of a sibling when the two share no parent, because the archive tells a
 * stepsibling only from the parents (14ab).
 */
export function StepSiblingAdvice(handle: Handle<Props>) {
  return () => {
    const { personName, relative } = handle.props
    const written = relative?.written
    return (
      <FoldedText>
        <summary>
          <IconChevronDown size={14} />
          Je to nevlastní sourozenec?
        </summary>
        <div mix={adviceStyle}>
          {relative === undefined ? (
            <>
              <p>
                Když nemají společného rodiče, nepoužívej volbu „Sourozenec“.
                Doplň jen vztahy, které chybí.
              </p>
              <ul>
                <li>
                  Je rodič druhé osoby nevlastním rodičem osoby {personName}? K
                  osobě {personName} ho přidej jako „Nevlastní rodič“. K tomuto
                  rodiči přidej druhou osobu jako „Dítě“.
                </li>
                <li>
                  Je rodič osoby {personName} nevlastním rodičem druhé osoby? K
                  osobě {personName} ho přidej jako „Rodič“. K tomuto rodiči
                  přidej druhou osobu jako „Nevlastní dítě“.
                </li>
              </ul>
            </>
          ) : (
            <>
              <p>
                Když nemají společného rodiče, doplň u stejného rodiče jen ty
                vztahy, které chybí.
              </p>
              <ul>
                <li>{writeWay(relative.name, personName)}</li>
                <li>{writeWay(personName, relative.name)}</li>
              </ul>
            </>
          )}
          <p>
            Pokud osoba v archivu ještě není, zapni „{NEW_PERSON_LABEL}“. Stačí
            příjmení.
          </p>
          {written !== undefined && (
            <p>
              Jakmile jsou oba vztahy v archivu, smaž v přehledu zapsaný vztah
              „Sourozenec“.{written.hasNote && " Smaže se i jeho poznámka."}
            </p>
          )}
          <p>
            Pokud o rodičích nic nevíš, archiv nevlastní sourozence nepozná.
            Napiš to do poznámky u osoby {personName}.
          </p>
        </div>
      </FoldedText>
    )
  }
}

const writeWay = (childName: string, stepChildName: string) =>
  `Je rodič osoby ${childName} nevlastním rodičem osoby ${stepChildName}? K osobě ${childName} ho přidej jako „Rodič“ a k osobě ${stepChildName} jako „Nevlastní rodič“.`