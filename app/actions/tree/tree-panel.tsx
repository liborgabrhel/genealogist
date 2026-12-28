import { css, type Handle } from "remix/component"

import { type PersonProfile } from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { PersonState } from "../../ui/person-state/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { toTreeOriginParams } from "../persons/dialog-origin.ts"
import { LifeEventFact } from "../persons/life-event-fact.tsx"
import { PersonSubtitle } from "../persons/person-subtitle.tsx"
import { PanelRelationships } from "./panel-relationships.tsx"
import { type TreeView } from "./tree-view.ts"

type Props = {
  profile: PersonProfile
  /** What the tree shows, for the way back to it and to the tree of somebody else. */
  view: TreeView
}

const panelStyle = css({
  "--side-padding": "var(--space-6)",
  minWidth: 0,
  borderTop: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-surface)",
  overflowWrap: "anywhere",
  "@media (width < 48rem)": { "--side-padding": "var(--space-4)" },
  "@container (width >= 880px)": {
    "--side-padding": "20px",
    borderTop: 0,
    borderLeft: "1px solid var(--border-default)",
  },
})

const headStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  justifyItems: "start",
  gap: "var(--space-3)",
  padding: "18px var(--side-padding) 20px",
  "& h2": { font: "var(--type-title)", letterSpacing: "-0.01em" },
  "& p": { margin: "2px 0 0", color: "var(--text-secondary)" },
})

const factsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(64px, max-content) minmax(0, 1fr)",
  gap: "6px var(--space-2)",
  margin: 0,
  "& > dt": { color: "var(--text-muted)" },
  "& > dd": { minWidth: 0, margin: 0 },
  // Apart enough for what is pressed for one not to reach over the other.
  "@media (width < 48rem)": {
    rowGap: "10px",
    "& > dd > a": { paddingBlock: "7px" },
  },
})

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-2)",
  paddingTop: "var(--space-1)",
})

/**
 * Who the anchor is, beside their tree (11k). It says what tells the person from others and who is around
 * them; the rest is on their page. Its dialogs lie over the tree and lead back to it.
 */
export function TreePanel(handle: Handle<Props>) {
  const titleId = `tree-panel-${handle.id}`

  return () => {
    const { profile, view } = handle.props
    const { life, person, professions, relatives } = profile
    const { first_name, gender, id, last_name } = person
    const name = writePersonName(first_name, last_name)
    const overTree = [
      { personId: id },
      { searchParams: toTreeOriginParams(id, id, view) },
    ] as const
    const formHref = routes.persons.edit.href(...overTree)
    return (
      <section aria-labelledby={titleId} data-side-panel="" mix={panelStyle}>
        <div mix={headStyle}>
          <div>
            <h2 id={titleId}>{name}</h2>
            <PersonSubtitle formHref={formHref} profile={profile} />
          </div>
          <PersonState gender={gender} hasAge state={life.state} />
          <dl mix={factsStyle}>
            <dt>Narození</dt>
            <dd>
              <LifeEventFact
                event={life.birth}
                formHref={formHref}
                name="narození"
              />
            </dd>
            {life.state.kind === "deceased" && (
              <>
                <dt>Úmrtí</dt>
                <dd>
                  <LifeEventFact
                    event={life.death}
                    formHref={formHref}
                    name="úmrtí"
                  />
                </dd>
              </>
            )}
            {professions.length > 0 && (
              <>
                <dt>Profese</dt>
                <dd>{professions.join(", ")}</dd>
              </>
            )}
          </dl>
          <div mix={actionsStyle}>
            <ButtonLink
              data-rmx-reset-scroll="manual"
              href={formHref}
              variant="primary"
            >
              Upravit osobu
            </ButtonLink>
            <ButtonLink href={routes.persons.show.href({ personId: id })}>
              <span>
                Stránka osoby<span mix={hiddenTextStyle}> {name}</span>
              </span>
            </ButtonLink>
          </div>
        </div>
        <PanelRelationships
          formHref={routes.persons.addRelationship.href(...overTree)}
          personId={id}
          personName={name}
          relatives={relatives}
          view={view}
        />
      </section>
    )
  }
}