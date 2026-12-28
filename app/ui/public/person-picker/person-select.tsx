import { css, type Handle, ref } from "remix/component"

import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { fieldAttributes } from "../field-control.ts"
import { selectStyle } from "../field-control-style.ts"
import { Field } from "../field/component.tsx"
import { writeOption } from "../describe-person.ts"

type Props = {
  defaultIds: string[]
  isNewOffered: boolean
  isSingle: boolean
  name: string
  onNode: (select: HTMLSelectElement) => void
  persons: PersonChoice[]
}

const boxStyle = css({
  display: "none",
  "@media (scripting: none)": { display: "grid" },
})

/**
 * What the form sends, whether the picker chose it or, without a script, a person did (12t). It holds the
 * choice, so the form, the question before a change is lost and the browser's step back know of it.
 */
export function PersonSelect(handle: Handle<Props>) {
  return () => {
    const { defaultIds, isNewOffered, isSingle, name } = handle.props
    const { onNode, persons } = handle.props
    const field = handle.context.get(Field)
    const { required, ...attributes } = fieldAttributes(field)
    return (
      <div mix={boxStyle}>
        <select
          {...attributes}
          aria-labelledby={field.labelId}
          aria-required={required || undefined}
          defaultValue={isSingle ? (defaultIds[0] ?? "") : defaultIds}
          id={undefined}
          mix={[selectStyle, ref((node) => onNode(node as HTMLSelectElement))]}
          multiple={!isSingle}
          name={name}
          // Hidden while a new person stands in for the choice, it would stop the form without a word.
          required={required && !isNewOffered}
        >
          {isSingle && <option value="">Nikdo nevybrán</option>}
          {persons.map((person) => (
            <option key={person.id} value={person.id}>
              {writeOption(person)}
            </option>
          ))}
        </select>
      </div>
    )
  }
}