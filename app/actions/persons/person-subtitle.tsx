import { type Handle } from "remix/component"

import { type PersonProfile } from "../../data/person-profile.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { MissingFact } from "./missing-fact.tsx"

type Props = {
  /** The form of the person, where a missing first name is filled in. */
  formHref: string
  profile: PersonProfile
}

/** The lines under the name of a person: who they are without a first name, and their name at birth (13d). */
export function PersonSubtitle(handle: Handle<Props>) {
  return () => {
    const { formHref, profile } = handle.props
    const { birth_last_name, first_name, id } = profile.person
    return (
      <>
        {first_name === null && (
          <p>
            {profile.roles.get(id) ?? (
              <MissingFact href={formHref} outcome="doplnit křestní jméno">
                křestní jméno neuvedeno
              </MissingFact>
            )}
          </p>
        )}
        {birth_last_name !== null && (
          <p>
            <span aria-hidden="true">roz.</span>
            <span mix={hiddenTextStyle}>rodné příjmení</span> {birth_last_name}
          </p>
        )}
      </>
    )
  }
}