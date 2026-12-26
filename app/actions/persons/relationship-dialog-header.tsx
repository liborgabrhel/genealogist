import { type Handle } from "remix/component"

import { DialogHeader } from "../../ui/dialog-header/component.tsx"
import { DialogTitle } from "../../ui/dialog-title/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"

type Props = {
  /** Takes the focus when the dialog opens. */
  isTitleFocused?: boolean
  /** Whose relationship it is. */
  person: PersonChoice
  title: string
}

/** What stands over the form of a relationship: what it does and to whom (14a, 14v). */
export function RelationshipDialogHeader(handle: Handle<Props>) {
  return () => {
    const { isTitleFocused, person, title } = handle.props
    const { firstName, lastName, role, years } = person
    return (
      <DialogHeader>
        <DialogTitle isFocused={isTitleFocused}>{title}</DialogTitle>
        <p>
          k osobě{" "}
          <strong>
            {writePersonName(firstName, lastName, role ?? undefined)}
          </strong>{" "}
          · <span aria-hidden="true">{years.text}</span>
          <span mix={hiddenTextStyle}>{years.spoken}</span>
        </p>
      </DialogHeader>
    )
  }
}