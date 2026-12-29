import { createController } from "remix/router"

import { findPersonList } from "../../data/person-list.server.ts"
import { routes } from "../../routes.ts"
import { openEventForm, submitEventForm } from "./add-event.tsx"
import { openPersonForm, submitPersonForm } from "./add-person.tsx"
import {
  openRelationshipForm,
  submitRelationshipForm,
} from "./add-relationship.tsx"
import {
  askToDeletePersonEvent,
  submitPersonEventDeletion,
} from "./delete-event.tsx"
import { askToDeletePerson, submitDeletion } from "./delete-person.tsx"
import {
  askToDeleteRelationship,
  submitRelationshipDeletion,
} from "./delete-relationship.tsx"
import { openPersonEvent, submitPersonEvent } from "./edit-event.tsx"
import { openPerson, submitPerson } from "./edit-person.tsx"
import { openRelationship, submitRelationship } from "./edit-relationship.tsx"
import { PersonsPage } from "./persons-page.tsx"
import { readPersonsView } from "./persons-view.ts"
import { submitPersonEventRestoration } from "./restore-event.ts"
import { submitRestoration } from "./restore-person.ts"
import { submitRelationshipRestoration } from "./restore-relationship.ts"
import { showPerson } from "./show-person.tsx"
import { showRelationships } from "./show-relationships.tsx"

export default createController(routes.persons, {
  actions: {
    async index({ database, render, url }) {
      const persons = await findPersonList(database, readPersonsView(url))
      return render(<PersonsPage persons={persons} />)
    },

    show: showPerson,
    add: openPersonForm,
    create: submitPersonForm,
    edit: openPerson,
    update: submitPerson,
    askToDelete: askToDeletePerson,
    delete: submitDeletion,
    restore: submitRestoration,
    addEvent: openEventForm,
    createEvent: submitEventForm,
    editEvent: openPersonEvent,
    updateEvent: submitPersonEvent,
    askToDeleteEvent: askToDeletePersonEvent,
    deleteEvent: submitPersonEventDeletion,
    restoreEvent: submitPersonEventRestoration,
    addRelationship: openRelationshipForm,
    createRelationship: submitRelationshipForm,
    relationships: showRelationships,
    editRelationship: openRelationship,
    updateRelationship: submitRelationship,
    askToDeleteRelationship,
    deleteRelationship: submitRelationshipDeletion,
    restoreRelationship: submitRelationshipRestoration,
  },
})