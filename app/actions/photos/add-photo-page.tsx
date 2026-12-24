import { type Handle } from "remix/component"

import { type PersonListItem } from "../../data/persons.server.ts"
import { type PhotoTypeListItem } from "../../data/photos.server.ts"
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
import { type PhotoValues } from "./photo-form.ts"
import { PhotoType } from "./public/photo-type.tsx"

type Props = {
  errors?: FieldErrors
  /** The persons a photo can be linked to. */
  persons: PersonListItem[]
  types: PhotoTypeListItem[]
  /** What the form was sent with, when it comes back with errors. */
  values?: PhotoValues
}

export function AddPhotoPage(handle: Handle<Props>) {
  return () => {
    const { errors = {}, persons, types, values } = handle.props
    const field = (name: "name" | "description" | "note") => ({
      id: `add-photo-${name}`,
      name,
      defaultValue: values?.[name],
      errors: errors[name],
    })

    return (
      <Document title="Add Photo">
        <Page>
          <PageHeader>
            <h2>Add Photo</h2>
          </PageHeader>
          <PageBody>
            <Form
              id="add-photo"
              action={routes.photos.create.href()}
              encType="multipart/form-data"
              errors={errors[""]}
            >
              <Fieldset columns={2}>
                <Input label="Name" type="text" required {...field("name")} />
                <Input
                  label="Description"
                  type="text"
                  {...field("description")}
                />
              </Fieldset>

              <Fieldset>
                <PhotoType
                  errors={errors}
                  newTypeName={values?.typeToCreate ?? ""}
                  selectedTypeId={values?.typeToConnect ?? ""}
                  types={types.map(({ id, name }) => ({ id, name }))}
                />
              </Fieldset>

              <Fieldset>
                <Input
                  label="File"
                  type="file"
                  accept="image/*"
                  required
                  id="add-photo-file"
                  name="file"
                  errors={errors["file"]}
                />
              </Fieldset>

              <Fieldset>
                <TextArea label="Note" {...field("note")} />
              </Fieldset>

              <Fieldset>
                {persons.length > 0 ? (
                  <select
                    multiple
                    aria-label="Persons"
                    id="add-photo-personsToConnect"
                    name="personsToConnect"
                    defaultValue={values?.personsToConnect ?? []}
                  >
                    {persons.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.first_name} {person.last_name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p>No persons to connect</p>
                )}
              </Fieldset>

              <button type="submit">Submit</button>
              <a href={routes.photos.index.href()}>Cancel</a>
            </Form>
          </PageBody>
        </Page>
      </Document>
    )
  }
}