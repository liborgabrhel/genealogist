import { redirect } from "remix/response/redirect"
import { createController } from "remix/router"

import { findEventList } from "../../data/event-list.server.ts"
import { routes } from "../../routes.ts"
import {
  askToDeleteArchiveEvent,
  submitArchiveEventDeletion,
} from "../persons/delete-event.tsx"
import { openArchiveEvent, submitArchiveEvent } from "../persons/edit-event.tsx"
import { submitArchiveEventRestoration } from "../persons/restore-event.ts"
import { openEntry, submitEntry } from "./add-event.tsx"
import { EventsPage } from "./events-page.tsx"
import {
  dropEmptyParams,
  isAtDate,
  readEventsView,
  readShownEventId,
  readUnreadYears,
} from "./events-view.ts"
import { askForDate, leaveUndated } from "./leave-undated.ts"

export default createController(routes.events, {
  actions: {
    async index({ database, render, url }) {
      const address = dropEmptyParams(url)
      if (address !== undefined) return redirect(address)
      const events = await findEventList(database, readEventsView(url))
      return render(
        <EventsPage
          events={events}
          focusedId={readShownEventId(url)}
          isFocusAtDate={isAtDate(url)}
          unreadYears={readUnreadYears(url)}
        />
      )
    },
    addEvent: openEntry,
    createEvent: submitEntry,
    editEvent: openArchiveEvent,
    updateEvent: submitArchiveEvent,
    askToDeleteEvent: askToDeleteArchiveEvent,
    deleteEvent: submitArchiveEventDeletion,
    restoreEvent: submitArchiveEventRestoration,
    leaveUndated,
    askForDate,
  },
})