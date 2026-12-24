import { type Handle } from "remix/component"

import { type EventListItem } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { Form } from "../../ui/form/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { Fieldset } from "../../ui/public/fieldset/component.tsx"
import { Input } from "../../ui/public/input/component.tsx"
import { TextArea } from "../../ui/public/text-area/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { Document } from "../document.tsx"
import { type PersonValues } from "./person-form.ts"
import { NewEvents } from "./public/new-events.tsx"

type Props = {
  errors?: FieldErrors
  /** The events a person can be linked to. */
  events: EventListItem[]
  /** What the form was sent with, when it comes back with errors. */
  values?: PersonValues
}

type TextField = Exclude<
  keyof PersonValues,
  "isAlive" | "eventsToConnect" | "eventsToCreate"
>

export function AddPersonPage(handle: Handle<Props>) {
  return () => {
    const { errors = {}, events, values } = handle.props
    const field = (name: TextField) => ({
      name,
      defaultValue: values?.[name],
      errors: errors[name],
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
              errors={errors[""]}
            >
              <Fieldset columns={2}>
                <Input
                  label="Jméno"
                  type="text"
                  required
                  {...field("firstName")}
                />
                <Input
                  label="Příjmení"
                  type="text"
                  required
                  {...field("lastName")}
                />
                <Input
                  label="Rodné příjmení"
                  type="text"
                  {...field("birthLastName")}
                />
              </Fieldset>

              <Fieldset columns={1}>
                <Input
                  label="Žijící"
                  type="checkbox"
                  name="isAlive"
                  defaultChecked={values?.isAlive ?? true}
                />
              </Fieldset>

              <Fieldset columns={2}>
                <Input label="Pohlaví" type="text" {...field("gender")} />
                <Input
                  label="Národnost"
                  type="text"
                  {...field("nationality")}
                />
                <Input
                  label="Etnická příslušnost"
                  type="text"
                  {...field("ethnicity")}
                />
                <Input
                  label="Vyznání"
                  type="text"
                  {...field("religiousAffiliation")}
                />
              </Fieldset>

              <Fieldset columns={1}>
                <TextArea label="Poznámka" {...field("note")} />
              </Fieldset>

              <section>
                <h2>Události</h2>

                {events.length > 0 ? (
                  <Fieldset>
                    <select
                      multiple
                      aria-label="Události"
                      id="add-person-eventsToConnect"
                      name="eventsToConnect"
                      defaultValue={values?.eventsToConnect ?? []}
                    >
                      {events.map((event) => (
                        <option key={event.id} value={event.id}>
                          {event.name} {event.date ? `(${event.date})` : ""}
                        </option>
                      ))}
                    </select>
                  </Fieldset>
                ) : (
                  <p>Zatím tu nejsou žádné události k připojení.</p>
                )}

                <NewEvents
                  errors={errors}
                  events={values?.eventsToCreate ?? []}
                />
              </section>

              <button type="submit">Uložit</button>
              <a href={routes.persons.index.href()}>Zrušit</a>
            </Form>
          </PageBody>
        </Page>
      </Document>
    )
  }
}