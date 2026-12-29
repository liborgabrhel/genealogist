import { get, post, route } from "remix/routes"

/** The URL contract shared by the router, links, redirects and tests. */
export const routes = route({
  home: get("/"),
  chooseTheme: post("/theme"),

  tree: {
    // Leads to the tree somebody looked at last.
    open: get("/tree"),
    index: get("/tree/:treePersonId"),
  },

  persons: {
    index: get("/persons"),
    // The one address of a person. The words below come before it, whatever the order here.
    show: get("/persons/:personId"),
    add: get("/persons/add-person"),
    create: post("/persons/add-person"),
    edit: get("/persons/edit-person/:personId"),
    update: post("/persons/edit-person/:personId"),
    askToDelete: get("/persons/delete-person/:personId"),
    delete: post("/persons/delete-person/:personId"),
    restore: post("/persons/restore-person/:changeId"),
    addEvent: get("/persons/add-event/:personId"),
    createEvent: post("/persons/add-event/:personId"),
    // An event belongs to several persons. The first id is whose page lies under the dialog.
    editEvent: get("/persons/edit-event/:personId/:eventId"),
    updateEvent: post("/persons/edit-event/:personId/:eventId"),
    askToDeleteEvent: get("/persons/delete-event/:personId/:eventId"),
    deleteEvent: post("/persons/delete-event/:personId/:eventId"),
    restoreEvent: post("/persons/restore-event/:personId/:changeId"),
    addRelationship: get("/persons/add-relationship/:personId"),
    createRelationship: post("/persons/add-relationship/:personId"),
    relationships: get("/persons/relationships/:personId"),
    // The id of the row that points at the person whose overview lies under the dialog.
    editRelationship: get("/persons/edit-relationship/:relationshipId"),
    updateRelationship: post("/persons/edit-relationship/:relationshipId"),
    askToDeleteRelationship: get(
      "/persons/delete-relationship/:relationshipId"
    ),
    deleteRelationship: post("/persons/delete-relationship/:relationshipId"),
    restoreRelationship: post(
      "/persons/restore-relationship/:personId/:changeId"
    ),
  },

  events: {
    index: get("/events"),
    // The same page with the form of a new event beside it.
    addEvent: get("/events/add-event"),
    createEvent: post("/events/add-event"),
    // The same dialogs as over the page of a person, over the page of all events.
    editEvent: get("/events/edit-event/:eventId"),
    updateEvent: post("/events/edit-event/:eventId"),
    askToDeleteEvent: get("/events/delete-event/:eventId"),
    deleteEvent: post("/events/delete-event/:eventId"),
    restoreEvent: post("/events/restore-event/:changeId"),
    // That nobody knows the date of the event, and the way back from it.
    leaveUndated: post("/events/leave-undated/:eventId"),
    askForDate: post("/events/ask-for-date/:eventId"),
  },

  photos: {
    index: get("/photos"),
    add: get("/photos/add-photo"),
    create: post("/photos/add-photo"),
    edit: get("/photos/edit-photo/:photoId"),
  },

  resources: {
    // A `:fileName` would end at the dot before the extension.
    document: get("/resources/documents/*fileName"),
    photo: get("/resources/photos/:photoId"),
  },
})