import { createController } from "remix/router"

import { findEventList } from "../../data/event-list.server.ts"
import { routes } from "../../routes.ts"
import {
  askToDeleteArchiveEvent,
  submitArchiveEventDeletion,
} from "../persons/delete-event.tsx"
import { openArchiveEvent, submitArchiveEvent } from "../persons/edit-event.tsx"
import { submitArchiveEventRestoration } from "../persons/restore-event.ts"
import { EventsPage } from "./events-page.tsx"
import { readEventsView, readShownEventId } from "./events-view.ts"

export default createController(routes.events, {
  actions: {
    async index({ database, render, url }) {
      const events = await findEventList(database, readEventsView(url))
      return render(
        <EventsPage events={events} focusedId={readShownEventId(url)} />
      )
    },
    editEvent: openArchiveEvent,
    updateEvent: submitArchiveEvent,
    askToDeleteEvent: askToDeleteArchiveEvent,
    deleteEvent: submitArchiveEventDeletion,
    restoreEvent: submitArchiveEventRestoration,
  },
})