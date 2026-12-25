import { css, type Handle } from "remix/component"

import { type EventListItem } from "../../data/events.server.ts"
import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { FormActions } from "../../ui/form-actions/component.tsx"
import { Form } from "../../ui/form/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { FieldColumns } from "../../ui/public/field-columns/component.tsx"
import { FieldInput } from "../../ui/public/field-input/component.tsx"
import { FieldLabel } from "../../ui/public/field-label/component.tsx"
import { FieldSelect } from "../../ui/public/field-select/component.tsx"
import { FieldTextArea } from "../../ui/public/field-text-area/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { Switch } from "../../ui/public/switch/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { writeDateSpan } from "../../utils/public/date-text.ts"
import { Document } from "../document.tsx"
import { type PersonValues } from "./person-form.ts"
import { NewEvents } from "./public/new-events.tsx"

type Props = {
  /** The database refused the person, not the form. */
  canRetry?: boolean
  errors?: FieldErrors
  /** The events a person can be linked to. */
  events: EventListItem[]
  /** The names a type of a new event is offered from. */
  eventTypes: string[]
  /** What the form was sent with, when it comes back with errors. */
  values?: PersonValues
}

type TextField = Exclude<
  keyof PersonValues,
  "isAlive" | "ownEventsToConnect" | "relatedEventsToConnect" | "eventsToCreate"
>

const eventsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
  "& > p": { margin: 0 },
})

function toOption({ date, id, name }: EventListItem) {
  return (
    <option key={id} value={id}>
      {name} ({writeDateSpan(date)})
    </option>
  )
}

export function AddPersonPage(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors = {}, events, eventTypes, values } = handle.props
    const control = (name: TextField) => ({
      name,
      defaultValue: values?.[name],
    })

    return (
      <Document title="Přidat osobu">
        <Page>
          <PageHeader>
            <PageTitle>Přidat osobu</PageTitle>
          </PageHeader>
          <PageBody>
            <Form
              id="add-person"
              action={routes.persons.create.href()}
              canRetry={canRetry}
              errors={errors[""]}
            >
              <FieldColumns>
                <Field errors={errors["firstName"]} isRequired>
                  <FieldLabel>Jméno</FieldLabel>
                  <FieldInput {...control("firstName")} />
                </Field>
                <Field
                  errors={errors["lastName"]}
                  hint="Podle matriky, ne podle dnešního zápisu."
                  isRequired
                >
                  <FieldLabel>Příjmení</FieldLabel>
                  <FieldInput {...control("lastName")} />
                </Field>
                <Field
                  errors={errors["birthLastName"]}
                  hint="Jen když se liší od současného."
                >
                  <FieldLabel>Rodné příjmení</FieldLabel>
                  <FieldInput {...control("birthLastName")} />
                </Field>
              </FieldColumns>

              <Switch name="isAlive" defaultChecked={values?.isAlive ?? true}>
                Žijící
              </Switch>

              <FieldColumns>
                <Field errors={errors["gender"]}>
                  <FieldLabel>Pohlaví</FieldLabel>
                  <FieldInput {...control("gender")} />
                </Field>
                <Field errors={errors["nationality"]}>
                  <FieldLabel>Národnost</FieldLabel>
                  <FieldInput {...control("nationality")} />
                </Field>
                <Field errors={errors["ethnicity"]}>
                  <FieldLabel>Etnická příslušnost</FieldLabel>
                  <FieldInput {...control("ethnicity")} />
                </Field>
                <Field errors={errors["religiousAffiliation"]}>
                  <FieldLabel>Vyznání</FieldLabel>
                  <FieldInput {...control("religiousAffiliation")} />
                </Field>
              </FieldColumns>

              <Field errors={errors["note"]}>
                <FieldLabel>Poznámka</FieldLabel>
                <FieldTextArea {...control("note")} />
              </Field>

              <section mix={eventsStyle}>
                <h2>Události</h2>

                {events.length > 0 ? (
                  <FieldColumns>
                    <Field errors={errors["ownEventsToConnect"]}>
                      <FieldLabel>Vlastní události</FieldLabel>
                      <FieldSelect
                        multiple
                        name="ownEventsToConnect"
                        defaultValue={values?.ownEventsToConnect ?? []}
                      >
                        {events.map(toOption)}
                      </FieldSelect>
                    </Field>
                    <Field
                      errors={errors["relatedEventsToConnect"]}
                      hint="Sem vyber jen události, které s osobou souvisejí, ale nejsou její vlastní."
                    >
                      <FieldLabel>Související události</FieldLabel>
                      <FieldSelect
                        multiple
                        name="relatedEventsToConnect"
                        defaultValue={values?.relatedEventsToConnect ?? []}
                      >
                        {events.map(toOption)}
                      </FieldSelect>
                    </Field>
                  </FieldColumns>
                ) : (
                  <p>Zatím tu nejsou žádné události k připojení.</p>
                )}

                <NewEvents
                  errors={errors}
                  events={values?.eventsToCreate ?? []}
                  eventTypes={eventTypes}
                />
              </section>

              <FormActions>
                <ButtonLink href={routes.persons.index.href()}>
                  Zrušit
                </ButtonLink>
                <SubmitButton waitingLabel="Ukládám">Uložit</SubmitButton>
              </FormActions>
            </Form>
          </PageBody>
        </Page>
      </Document>
    )
  }
}