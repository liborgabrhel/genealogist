/** Whether a field of the form holds something else than what the page came with. */
export function hasChanges(form: HTMLFormElement): boolean {
  return [...form.elements].some((control) => {
    if (control instanceof HTMLSelectElement) {
      return [...control.options].some(
        (option) => option.selected !== option.defaultSelected
      )
    }
    if (control instanceof HTMLTextAreaElement) {
      return control.value !== control.defaultValue
    }
    if (!(control instanceof HTMLInputElement)) return false
    return control.type === "checkbox" || control.type === "radio"
      ? control.checked !== control.defaultChecked
      : control.value !== control.defaultValue
  })
}