import { css, type Handle, ref } from "remix/component"

import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { fieldAttributes } from "../field-control.ts"
import { selectStyle } from "../field-control-style.ts"
import { Field } from "../field/component.tsx"
import { writeOption } from "./describe-person.ts"

type Props = {
  defaultIds: string[]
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
    const { defaultIds, isSingle, name, onNode, persons } = handle.props
    const field = handle.context.get(Field)
    return (
      <div mix={boxStyle}>
        <select
          {...fieldAttributes(field)}
          aria-labelledby={field.labelId}
          defaultValue={isSingle ? (defaultIds[0] ?? "") : defaultIds}
          id={undefined}
          mix={[selectStyle, ref((node) => onNode(node as HTMLSelectElement))]}
          multiple={!isSingle}
          name={name}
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