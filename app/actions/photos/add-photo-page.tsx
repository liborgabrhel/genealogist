import { css, type Handle } from "remix/component"

import { type PersonListItem } from "../../data/persons.server.ts"
import { type PhotoTypeListItem } from "../../data/photos.server.ts"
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
import { type FieldErrors } from "../../utils/form-values.ts"
import { writePersonName } from "../../utils/person-name.ts"
import { Document } from "../document.tsx"
import { type PhotoValues } from "./photo-form.ts"
import { PhotoType } from "./public/photo-type.tsx"

type Props = {
  /** The database refused the photo, not the form. */
  canRetry?: boolean
  errors?: FieldErrors
  /** The persons a photo can be linked to. */
  persons: PersonListItem[]
  types: PhotoTypeListItem[]
  /** What the form was sent with, when it comes back with errors. */
  values?: PhotoValues
}

export function AddPhotoPage(handle: Handle<Props>) {
  return () => {
    const { canRetry, errors = {}, persons, types, values } = handle.props
    const control = (name: "name" | "description" | "note") => ({
      name,
      defaultValue: values?.[name],
    })

    return (
      <Document title="Nahrát fotku">
        <Page>
          <PageHeader>
            <PageTitle>Nahrát fotku</PageTitle>
          </PageHeader>
          <PageBody>
            <Form
              id="add-photo"
              action={routes.photos.create.href()}
              canRetry={canRetry}
              encType="multipart/form-data"
              errors={errors[""]}
            >
              <FieldColumns>
                <Field errors={errors["name"]} isRequired>
                  <FieldLabel>Název</FieldLabel>
                  <FieldInput {...control("name")} />
                </Field>
                <Field errors={errors["description"]}>
                  <FieldLabel>Popis</FieldLabel>
                  <FieldInput {...control("description")} />
                </Field>
              </FieldColumns>

              <PhotoType
                errors={errors}
                newTypeName={values?.typeToCreate ?? ""}
                selectedTypeId={values?.typeToConnect ?? ""}
                types={types.map(({ id, name }) => ({ id, name }))}
              />

              <Field errors={errors["file"]} isRequired>
                <FieldLabel>Soubor</FieldLabel>
                <FieldInput type="file" accept="image/*" name="file" />
              </Field>

              <Field errors={errors["note"]}>
                <FieldLabel>Poznámka</FieldLabel>
                <FieldTextArea {...control("note")} />
              </Field>

              {persons.length > 0 ? (
                <Field>
                  <FieldLabel>Připojit osoby</FieldLabel>
                  <FieldSelect
                    multiple
                    name="personsToConnect"
                    defaultValue={values?.personsToConnect ?? []}
                  >
                    {persons.map((person) => (
                      <option key={person.id} value={person.id}>
                        {writePersonName(person.first_name, person.last_name)}
                      </option>
                    ))}
                  </FieldSelect>
                </Field>
              ) : (
                <p mix={css({ margin: 0 })}>
                  Zatím tu nejsou žádné osoby k připojení.
                </p>
              )}

              <FormActions>
                <ButtonLink href={routes.photos.index.href()}>
                  Zrušit
                </ButtonLink>
                <SubmitButton waitingLabel="Ukládání…">Uložit</SubmitButton>
              </FormActions>
            </Form>
          </PageBody>
        </Page>
      </Document>
    )
  }
}