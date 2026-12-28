import { clientEntry, css, type Handle, ref } from "remix/component"

import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { writePersonName } from "../../../utils/public/person-name.ts"
import { FieldLabel } from "../field-label/component.tsx"
import { Field } from "../field/component.tsx"
import { hiddenTextStyle } from "../hidden-text-style.ts"
import { moveActive } from "../move-active.ts"
import { placeMenu } from "../place-menu.ts"
import { ChosenPersons } from "./chosen-persons.tsx"
import { speakPerson } from "../describe-person.ts"
import { PersonSelect } from "./person-select.tsx"
import { PersonsMenu, speakFound } from "./persons-menu.tsx"
import {
  adopt,
  choose,
  explainOmission,
  findFirstActive,
  findPersons,
  MENU_LENGTH,
  type Omission,
} from "./picker-state.ts"
import { ReleasedPerson } from "./released-person.tsx"
import { SearchBox } from "./search-box.tsx"

/** Another place of the form, where nobody can be in both. */
type Elsewhere = {
  /** Who is there. Whoever comes to it leaves the picker. */
  ids: string[]
  /** What the menu says of them. */
  note: string
  /** Where they come from when they are chosen, _z pole „…“_. */
  origin: string
}

type Props = {
  /** Who is chosen when the page comes. */
  defaultIds?: string[]
  elsewhere?: Elsewhere[]
  /** Why the server refused the choice, shown until it is another. */
  errors?: string[]
  hint?: string
  /** All before it in the dialog is answered, so `DialogGuard` gives it the focus. */
  isFirstQuestion?: boolean
  /** A heading over the picker says the same as its label. */
  isLabelHidden?: boolean
  /**
   * The menu offers to write down somebody new under the typed name. The picker only empties itself and
   * says so by `NEW_PERSON_EVENT`, with the name as its `detail`.
   */
  isNewOffered?: boolean
  isRequired?: boolean
  /** One person, whom the next choice replaces. */
  isSingle?: boolean
  /** Another answer of the form stands in for the choice, which is kept but asked for no more. */
  isUnused?: boolean
  label: string
  name: string
  /** Those another answer of the form leaves out, whom the search does find in the archive (14g). */
  omission?: Omission
  /**
   * Those who can be chosen, from `findPersonChoices()`. Somebody chosen who leaves them is let go. With
   * `isSingle` they come back with them unless another was chosen.
   */
  persons: PersonChoice[]
  /** What the field says when nobody is chosen and somebody has to be. */
  requiredError?: string
  /** What the field says when a name was typed and nobody chosen by it. */
  searchError?: string
  /** Whom the form is about, who is told of only when the search finds nobody else. */
  subject?: Omission
}

/** Bubbles from the picker when the offer of a new person is taken. */
export const NEW_PERSON_EVENT = "person-picker:new-person"

/**
 * Bubbles from the picker once it has taken over what the server drew. Until then it needs the `persons`
 * of the server, or the `<select>` ends with some of them twice.
 */
export const PICKER_READY_EVENT = "person-picker:ready"

const readIdsElsewhere = ({ elsewhere = [] }: Props) =>
  elsewhere.flatMap(({ ids }) => ids)

const pickerStyle = css({
  // Each menu hangs from the field of its own picker.
  anchorScope: "--menu-field",
  position: "relative",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-2)",
  width: "100%",
})

/**
 * Finds somebody the archive has, tells them from a namesake and adds them to the form (12c): one person,
 * or several. Without a script it is a `<select>`, which also keeps the choice when there is one, and says
 * by its `change` that it is another, also when somebody was let go.
 */
export const PersonPicker = clientEntry(
  import.meta.url,
  function PersonPicker(handle: Handle<Props>) {
    const menuId = `person-picker-${handle.id}`
    let picker: HTMLElement
    let input: HTMLInputElement
    let select: HTMLSelectElement
    let menu: HTMLElement

    let defaultKey = (handle.props.defaultIds ?? []).join()
    /** The last chosen one first. */
    let chosen = handle.props.defaultIds ?? []
    let idsElsewhere = readIdsElsewhere(handle.props)
    /** Whom the form around knows of. */
    let announced = chosen
    let search = ""
    let isOpen = false
    let active: number | undefined
    let announcement = ""
    /** Why the form could not be sent, until it is put right. */
    let refusal: string | undefined
    let people: PersonChoice[] = []
    /** Who was let go because they left `persons`, until somebody is chosen. */
    let released: PersonChoice | undefined
    /** The errors the person has already answered; the server's next ones are another array. */
    let settledErrors: string[] | undefined

    /** Why the form cannot be sent as it is. A name nobody was chosen by would be lost without a word. */
    function findRefusal(): string | undefined {
      const {
        isRequired,
        isUnused,
        requiredError = "Vyber osobu.",
        searchError = "Vyber osobu z nabídky, nebo smaž text v poli.",
      } = handle.props
      if (isUnused) return undefined
      if (search.trim() !== "") return searchError
      return isRequired && chosen.length === 0 ? requiredError : undefined
    }

    const countShown = () =>
      Math.min(findPersons(handle.props.persons, search).length, MENU_LENGTH)

    /** A new person needs a name to be offered under. */
    const isNewOffered = () =>
      handle.props.isNewOffered === true && search.trim() !== ""

    function open() {
      // A menu of nobody would have nothing to say.
      if (handle.props.persons.length === 0 && search.trim() === "") {
        close()
        return
      }
      isOpen = true
      const foundCount = countShown()
      active = findFirstActive({
        foundCount,
        isNewOffered: isNewOffered(),
        isOmitting:
          explainOmission(search, foundCount, handle.props) !== undefined,
        search,
      })
    }

    function close() {
      isOpen = false
      active = undefined
    }

    function setSearch(next: string) {
      search = next
      if (refusal !== undefined && search.trim() === "") refusal = findRefusal()
    }

    function setChosen(next: string[]) {
      chosen = next
      released = undefined
      settledErrors = handle.props.errors
    }

    function clearSearch() {
      setSearch("")
      input.value = ""
      close()
    }

    function pick(person: PersonChoice) {
      const { elsewhere = [], isSingle = false } = handle.props
      const left = chosen.includes(person.id)
        ? undefined
        : elsewhere.find(({ ids }) => ids.includes(person.id))
      setChosen(choose(chosen, person.id, isSingle))
      clearSearch()
      announcement =
        left === undefined
          ? `Vybráno: ${speakPerson(person)}`
          : `Osoba ${writePersonName(person.firstName, person.lastName)} se přesunula ${left.origin}.`
      void handle.update()
    }

    function addNew() {
      const detail = search.trim()
      clearSearch()
      announcement = ""
      void handle.update()
      picker.dispatchEvent(
        new CustomEvent(NEW_PERSON_EVENT, { bubbles: true, detail })
      )
    }

    function remove(person: PersonChoice) {
      setChosen(chosen.filter((id) => id !== person.id))
      announcement = `Odebráno: ${speakPerson(person)}`
    }

    async function removeByButton(person: PersonChoice, event: MouseEvent) {
      const index = chosen.indexOf(person.id)
      remove(person)
      const { aborted } = await handle.update()
      // The focus in the field would bring out the keyboard of a phone.
      const isTouch =
        event instanceof PointerEvent && event.pointerType === "touch"
      if (aborted || isTouch) return
      const buttons = picker.querySelectorAll<HTMLElement>("li > button")
      const next = buttons[index] ?? input
      next.focus()
    }

    function type() {
      setSearch(input.value)
      open()
      const { length } = findPersons(handle.props.persons, search)
      announcement =
        search.trim() === ""
          ? ""
          : speakFound(
              search,
              length,
              explainOmission(search, length, handle.props)
            )
      void handle.update()
    }

    function press(event: KeyboardEvent) {
      // The key belongs to the letter that is being composed. Safari says so only by the code.
      if (event.isComposing || event.keyCode === 229) return
      const { key } = event
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault()
        if (isOpen) {
          active = moveActive(
            active,
            key === "ArrowDown" ? 1 : -1,
            countShown() + (isNewOffered() ? 1 : 0)
          )
        } else open()
      } else if (key === "Enter") {
        // It chooses, and never sends a form somebody is still filling in.
        event.preventDefault()
        if (!isOpen || active === undefined) return
        // The offer of a new person stands after those that are drawn, not after all that are found.
        if (active === countShown()) addNew()
        else pick(findPersons(handle.props.persons, search)[active]!)
        return
      } else if (key === "Escape" && isOpen) {
        // The dialog around stays open.
        event.preventDefault()
        event.stopPropagation()
        close()
      } else if (key === "Backspace" && input.value === "" && !event.repeat) {
        const last = handle.props.persons.find(({ id }) => id === chosen[0])
        if (last === undefined) return
        remove(last)
      } else return
      void handle.update()
    }

    function refuse(event: Event) {
      // What is wrong stands under the field, where it stays, instead of in a bubble.
      event.preventDefault()
      refusal = findRefusal()
      if (input.form?.querySelector(":invalid:not(fieldset)") === input) {
        input.focus()
      }
      void handle.update()
    }

    /** Takes over what came to the controls without the script: a letter typed early, or a step back. */
    function readControls() {
      const ids = [...select.selectedOptions]
        .map(({ value }) => value)
        .filter((id) => id !== "")
      if (
        search === input.value &&
        ids.toSorted().join() === chosen.toSorted().join()
      ) {
        return
      }
      search = input.value
      chosen = adopt(chosen, ids)
      void handle.update()
    }

    /** Writes into the page what no attribute can say. */
    function syncPage(signal: AbortSignal) {
      if (signal.aborted) return
      if (handle.props.isUnused) input.value = ""
      for (const option of select.options) {
        option.selected =
          option.value === ""
            ? chosen.length === 0
            : chosen.includes(option.value)
      }
      if (chosen.toSorted().join() !== announced.toSorted().join()) {
        announced = chosen
        // The browser says these only of what a person did to the select.
        for (const type of ["input", "change"]) {
          select.dispatchEvent(new Event(type, { bubbles: true }))
        }
      }
      // The browser cannot show what is wrong at a control that is not drawn.
      select.required = false
      input.setCustomValidity(findRefusal() ?? "")

      if (isOpen && !menu.matches(":popover-open")) {
        menu.dataset["side"] = placeMenu(picker, input.parentElement!)
        menu.showPopover()
      }
      if (!isOpen && menu.matches(":popover-open")) menu.hidePopover()
      if (active !== undefined) {
        document
          .getElementById(`${menuId}-${active}`)
          ?.scrollIntoView({ block: "nearest" })
      }
    }

    handle.queueTask((signal) => {
      if (signal.aborted) return
      readControls()
      picker.dispatchEvent(
        new CustomEvent(PICKER_READY_EVENT, { bubbles: true })
      )
      // The keyboard of a phone comes out only after the menu, and takes a half of its room.
      window.visualViewport?.addEventListener(
        "resize",
        () => {
          if (isOpen)
            menu.dataset["side"] = placeMenu(picker, input.parentElement!)
        },
        { signal: handle.signal }
      )
    })

    return () => {
      const { hint, isRequired, isSingle = false, label, name } = handle.props
      const { defaultIds = [], isLabelHidden, isUnused } = handle.props
      const { omission, persons } = handle.props
      if (isUnused) {
        search = ""
        announcement = ""
        refusal = undefined
        close()
      }
      if (defaultIds.join() !== defaultKey) {
        // The runtime keeps the picker when the form comes back, or belongs to another record.
        defaultKey = defaultIds.join()
        chosen = adopt(chosen, defaultIds)
      }
      const { elsewhere = [] } = handle.props
      const nextElsewhere = readIdsElsewhere(handle.props)
      const gained = nextElsewhere.filter((id) => !idsElsewhere.includes(id))
      idsElsewhere = nextElsewhere
      if (chosen.some((id) => gained.includes(id))) {
        setChosen(chosen.filter((id) => !gained.includes(id)))
      }
      const byId = new Map(persons.map((person) => [person.id, person]))
      const gone = people.find(({ id }) => !byId.has(id))
      if (gone !== undefined) {
        released = gone
        announcement = `Odebráno: ${speakPerson(gone)}`
      } else if (
        released !== undefined &&
        chosen.length === 0 &&
        byId.has(released.id)
      ) {
        announcement = `Vybráno: ${speakPerson(released)}`
        setChosen([released.id])
        if (refusal !== undefined) refusal = findRefusal()
      }
      people = chosen.flatMap((id) => byId.get(id) ?? [])
      chosen = people.map(({ id }) => id)

      const errors =
        handle.props.errors === settledErrors ? undefined : handle.props.errors
      const found = isOpen ? findPersons(persons, search) : undefined
      // Somebody else can be missing for another reason, and a chosen one stands in their place.
      const isReleased =
        people.length === 0 &&
        omission?.persons.some(({ id }) => id === released?.id)
      handle.queueTask(syncPage)

      return (
        <div mix={[pickerStyle, ref((node) => (picker = node))]}>
          <Field
            errors={refusal === undefined ? errors : [refusal]}
            hint={hint}
            isRequired={isRequired}
          >
            <FieldLabel isHidden={isLabelHidden}>{label}</FieldLabel>
            <SearchBox
              activeId={
                active === undefined ? undefined : `${menuId}-${active}`
              }
              isFirstQuestion={handle.props.isFirstQuestion === true}
              isNewOffered={handle.props.isNewOffered === true}
              isOpen={isOpen}
              menuId={menuId}
              onInput={type}
              onKey={press}
              onLeave={() => {
                // Another window took the focus, and gives it back to the field.
                if (document.activeElement === input || !isOpen) return
                close()
                void handle.update()
              }}
              onNode={(node) => (input = node)}
              onPress={() => {
                if (isOpen) return
                open()
                void handle.update()
              }}
              onRefuse={refuse}
              placeholder={
                chosen.length === 0
                  ? "Jméno nebo příjmení"
                  : isSingle
                    ? "Vybrat jinou osobu"
                    : "Vybrat další osobu"
              }
            />
            <PersonsMenu
              active={active}
              chosen={chosen}
              elsewhere={elsewhere}
              found={found}
              id={menuId}
              isNewOffered={isOpen && isNewOffered()}
              isSingle={isSingle}
              omission={
                found && explainOmission(search, found.length, handle.props)
              }
              onAdd={addNew}
              onChoose={pick}
              onNode={(node) => (menu = node)}
              search={search}
            />
            <PersonSelect
              defaultIds={defaultIds}
              isNewOffered={handle.props.isNewOffered === true}
              isSingle={isSingle}
              name={name}
              onNode={(node) => (select = node)}
              persons={persons}
            />
          </Field>
          {people.length > 0 && (
            <ChosenPersons
              onRemove={(person, event) => void removeByButton(person, event)}
              persons={people}
            />
          )}
          {isReleased && (
            <ReleasedPerson person={released!} sentence={omission!.sentence} />
          )}
          <span mix={hiddenTextStyle} role="status">
            {announcement}
          </span>
        </div>
      )
    }
  }
)