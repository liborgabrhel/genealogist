import { type Handle } from "remix/component"

import { type EventListItem } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { Form } from "../../ui/form/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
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
      id: `add-person-${name}`,
      name,
      defaultValue: values?.[name],
      errors: errors[name],
    })

    return (
      <Document title="Add Person">
        <Page>
          <PageHeader>
            <h2>Add Person</h2>
          </PageHeader>
          <PageBody>
            <Form
              id="add-person"
              action={routes.persons.create.href()}
              errors={errors[""]}
            >
              <Fieldset columns={2}>
                <Input
                  label="First Name"
                  type="text"
                  required
                  {...field("firstName")}
                />
                <Input
                  label="Last Name"
                  type="text"
                  required
                  {...field("lastName")}
                />
                <Input
                  label="Birth Last Name"
                  type="text"
                  {...field("birthLastName")}
                />
              </Fieldset>

              <Fieldset columns={1}>
                <Input
                  label="Is Alive"
                  type="checkbox"
                  id="add-person-isAlive"
                  name="isAlive"
                  defaultChecked={values?.isAlive ?? true}
                />
              </Fieldset>

              <Fieldset columns={2}>
                <Input label="Gender" type="text" {...field("gender")} />
                <Input
                  label="Nationality"
                  type="text"
                  {...field("nationality")}
                />
                <Input label="Ethnicity" type="text" {...field("ethnicity")} />
                <Input
                  label="Religious Affiliation"
                  type="text"
                  {...field("religiousAffiliation")}
                />
              </Fieldset>

              <Fieldset columns={1}>
                <TextArea label="Note" {...field("note")} />
              </Fieldset>

              <section>
                <h3>Events</h3>

                {events.length > 0 ? (
                  <Fieldset>
                    <select
                      multiple
                      aria-label="Events"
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
                  <p>No events available to link.</p>
                )}

                <NewEvents
                  errors={errors}
                  events={values?.eventsToCreate ?? []}
                />
              </section>

              <button type="submit">Create</button>
              <a href={routes.persons.index.href()}>Cancel</a>
            </Form>
          </PageBody>
        </Page>
      </Document>
    )
  }
}