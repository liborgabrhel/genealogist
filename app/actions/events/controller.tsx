import { createController } from "remix/router"

import { findEventList } from "../../data/event-list.server.ts"
import { routes } from "../../routes.ts"
import { EventsPage } from "./events-page.tsx"
import { readEventsView } from "./events-view.ts"

export default createController(routes.events, {
  actions: {
    async index({ database, render, url }) {
      const events = await findEventList(database, readEventsView(url))
      return render(<EventsPage events={events} />)
    },
  },
})