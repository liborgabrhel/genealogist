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
import { isAtDate, readEventsView, readShownEventId } from "./events-view.ts"
import { askForDate, leaveUndated } from "./leave-undated.ts"

export default createController(routes.events, {
  actions: {
    async index({ database, render, url }) {
      const events = await findEventList(database, readEventsView(url))
      return render(
        <EventsPage
          events={events}
          focusedId={readShownEventId(url)}
          isFocusAtDate={isAtDate(url)}
        />
      )
    },
    editEvent: openArchiveEvent,
    updateEvent: submitArchiveEvent,
    askToDeleteEvent: askToDeleteArchiveEvent,
    deleteEvent: submitArchiveEventDeletion,
    restoreEvent: submitArchiveEventRestoration,
    leaveUndated,
    askForDate,
  },
})