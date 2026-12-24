import { type FakeArchive, type FakePerson } from "./fake-archive.ts"

const JOSEF_AND_MARIE = ["josef-novotny", "marie-novotna"]

/** A child of Josef and Marie, the generation the tree is widest in. */
function child(
  key: string,
  firstName: string,
  gender: FakePerson["gender"]
): FakePerson {
  return {
    key,
    firstName,
    lastName: gender === "male" ? "Novotný" : "Novotná",
    gender,
    isAlive: false,
    nationality: "česká",
    parents: JOSEF_AND_MARIE,
  }
}

function birth(
  person: string,
  name: string,
  date: string,
  place = "Kutná Hora"
) {
  return {
    date,
    name: `Narození: ${name}`,
    persons: [person],
    place,
    type: "birth",
  }
}

function death(
  person: string,
  name: string,
  date: string,
  place = "Kutná Hora"
) {
  return {
    date,
    name: `Úmrtí: ${name}`,
    persons: [person],
    place,
    type: "death",
  }
}

/**
 * The made-up family of the design canvas, with the names and the years of its tree (11a). It has
 * what a real archive has: a missing parent, a child who died in its first year, days nobody
 * knows, photos of nobody known.
 */
export const NOVOTNY_FAMILY: FakeArchive = {
  persons: [
    {
      key: "antonin-novotny",
      firstName: "Antonín",
      lastName: "Novotný",
      gender: "male",
      isAlive: false,
      nationality: "česká",
      parents: [],
      professions: ["Sedlák"],
      religiousAffiliation: "římskokatolické",
    },
    {
      key: "terezie-novotna",
      firstName: "Terezie",
      lastName: "Novotná",
      birthLastName: "Malá",
      gender: "female",
      isAlive: false,
      nationality: "česká",
      parents: [],
      religiousAffiliation: "římskokatolické",
    },
    {
      key: "vaclav-dvorak",
      firstName: "Václav",
      lastName: "Dvořák",
      gender: "male",
      isAlive: false,
      nationality: "česká",
      parents: [],
      professions: ["Kovář"],
    },
    {
      key: "josef-novotny",
      firstName: "Josef",
      lastName: "Novotný",
      gender: "male",
      isAlive: false,
      nationality: "česká",
      parents: ["antonin-novotny", "terezie-novotna"],
      professions: ["Železničář"],
      religiousAffiliation: "římskokatolické",
    },
    {
      key: "marie-novotna",
      firstName: "Marie",
      lastName: "Novotná",
      birthLastName: "Dvořáková",
      gender: "female",
      isAlive: false,
      nationality: "česká",
      note: "Matka není známá, v matrice je jen otec.",
      parents: ["vaclav-dvorak"],
    },
    child("vojtech-novotny", "Vojtěch", "male"),
    child("frantisek-novotny", "František", "male"),
    child("jaroslav-novotny", "Jaroslav", "male"),
    child("helena-novotna", "Helena", "female"),
    child("ludmila-novotna", "Ludmila", "female"),
    {
      ...child("anna-novakova", "Anna", "female"),
      lastName: "Nováková",
      birthLastName: "Novotná",
      note: "Podle vzpomínek Evy učila Anna v Kutné Hoře na obecné škole až do přestěhování do Prahy v roce 1961.",
      professions: ["Učitelka"],
      religiousAffiliation: "římskokatolické",
    },
    child("karel-novotny", "Karel", "male"),
    child("bozena-novotna", "Božena", "female"),
    {
      key: "jiri-novak",
      firstName: "Jiří",
      lastName: "Novák",
      gender: "male",
      isAlive: false,
      nationality: "česká",
      parents: [],
    },
    {
      key: "petr-novak",
      firstName: "Petr",
      lastName: "Novák",
      gender: "male",
      isAlive: true,
      nationality: "česká",
      parents: ["jiri-novak", "anna-novakova"],
    },
    {
      key: "eva-novakova",
      firstName: "Eva",
      lastName: "Nováková",
      gender: "female",
      isAlive: true,
      nationality: "česká",
      parents: ["jiri-novak", "anna-novakova"],
    },
  ],
  marriages: [
    ["antonin-novotny", "terezie-novotna"],
    ["josef-novotny", "marie-novotna"],
    ["jiri-novak", "anna-novakova"],
  ],
  events: [
    birth("antonin-novotny", "Antonín Novotný", "1866-06-11", "Křesetice"),
    death("antonin-novotny", "Antonín Novotný", "1938-02-20", "Křesetice"),
    birth("terezie-novotna", "Terezie Malá", "1872-10-03", "Křesetice"),
    death("terezie-novotna", "Terezie Novotná", "1949-12-28", "Křesetice"),
    birth("vaclav-dvorak", "Václav Dvořák", "1868-09-25"),
    death("vaclav-dvorak", "Václav Dvořák", "1931-04-17"),
    birth("josef-novotny", "Josef Novotný", "1902-03-08", "Křesetice"),
    {
      date: "1923-05-12",
      name: "Sňatek: Josef Novotný a Marie Dvořáková",
      persons: JOSEF_AND_MARIE,
      place: "Kutná Hora, sv. Jakub",
      type: "marriage",
    },
    death("josef-novotny", "Josef Novotný", "1978-01-30"),
    birth("marie-novotna", "Marie Dvořáková", "1905-08-14"),
    death("marie-novotna", "Marie Novotná", "1989-11-05"),
    birth("vojtech-novotny", "Vojtěch Novotný", "1924-04-02"),
    death("vojtech-novotny", "Vojtěch Novotný", "1998-07-19"),
    birth("frantisek-novotny", "František Novotný", "1926-10-09"),
    death("frantisek-novotny", "František Novotný", "1991-03-22"),
    birth("jaroslav-novotny", "Jaroslav Novotný", "1928-05-30"),
    death("jaroslav-novotny", "Jaroslav Novotný", "1996-12-11"),
    birth("helena-novotna", "Helena Novotná", "1931-01-26"),
    death("helena-novotna", "Helena Novotná", "2018-09-04"),
    birth("ludmila-novotna", "Ludmila Novotná", "1933-02-07"),
    death("ludmila-novotna", "Ludmila Novotná", "1933-06-21"),
    birth("anna-novakova", "Anna Novotná", "1934-03-14"),
    {
      date: "1953-09-01",
      name: "Nástup do zaměstnání: Anna Novotná",
      persons: ["anna-novakova"],
      place: "Obecná škola, Kutná Hora",
      type: "employment",
    },
    {
      date: null,
      name: "Sňatek: Jiří Novák a Anna Novotná",
      note: "Známý je jen rok 1957.",
      persons: ["jiri-novak", "anna-novakova"],
      type: "marriage",
    },
    death("anna-novakova", "Anna Nováková", "2019-11-02", "Praha"),
    birth("karel-novotny", "Karel Novotný", "1936-08-18"),
    death("karel-novotny", "Karel Novotný", "2002-05-06"),
    birth("bozena-novotna", "Božena Novotná", "1939-12-01"),
    {
      date: null,
      name: "Úmrtí: Božena Novotná",
      note: "Rok úmrtí nikdo neví.",
      persons: ["bozena-novotna"],
      type: "death",
    },
    birth("jiri-novak", "Jiří Novák", "1930-07-23", "Kolín"),
    death("jiri-novak", "Jiří Novák", "2011-02-15", "Praha"),
    birth("petr-novak", "Petr Novák", "1959-04-27"),
    birth("eva-novakova", "Eva Nováková", "1962-09-10", "Praha"),
  ],
  residences: [
    {
      key: "husova-14",
      name: "Husova 14",
      description: "Nájemní dům v centru, v roce 1974 zbouraný.",
      buildingNumber: "14",
      street: "Husova",
      city: "Kutná Hora",
      postalCode: "284 01",
      coordinates: "49.9484, 15.2681",
      persons: [
        ...JOSEF_AND_MARIE,
        "vojtech-novotny",
        "anna-novakova",
        "bozena-novotna",
      ],
    },
    {
      key: "kresetice-8",
      name: "Křesetice, statek č. 8",
      buildingNumber: "8",
      city: "Křesetice",
      persons: ["antonin-novotny", "terezie-novotna", "josef-novotny"],
    },
  ],
  photos: [
    {
      key: "anna-svatebni-portret",
      name: "Anna Nováková, svatební portrét",
      description:
        "Mladá žena v bílých šatech s kyticí a muž v tmavém obleku, ateliérové pozadí.",
      note: "Vzadu na kartonu tužkou „foto Jelínek, Kolín“.",
      persons: ["anna-novakova", "jiri-novak"],
      type: "Portrét",
    },
    {
      key: "skupina-pred-kostelem",
      name: "Neurčená skupina před kostelem",
      persons: [],
      type: "Skupinová",
    },
    {
      key: "josef-v-uniforme",
      name: "Josef Novotný v uniformě",
      description: "Mladý muž ve vojenské uniformě, celá postava.",
      persons: ["josef-novotny"],
      type: "Portrét",
    },
    {
      key: "statek-v-kreseticich",
      name: "Statek v Křeseticích",
      description: "Přízemní stavení s bránou, před ním povoz.",
      persons: ["antonin-novotny", "terezie-novotna"],
      type: "Místo",
    },
    {
      key: "pohreb-vaclava-dvoraka",
      name: "Pohřeb Václava Dvořáka",
      persons: [...JOSEF_AND_MARIE],
      type: "Událost",
    },
    {
      key: "vysvedceni-anny",
      name: "Vysvědčení Anny Novákové",
      persons: ["anna-novakova"],
      type: "Foto dokumentu",
    },
    {
      key: "svatba-u-sv-jakuba",
      name: "Svatba u sv. Jakuba",
      description: "Svatební průvod před kostelem.",
      persons: [...JOSEF_AND_MARIE, "vaclav-dvorak"],
      type: "Událost",
    },
    {
      key: "dum-v-husove-ulici",
      name: "Dům v Husově ulici, Kutná Hora",
      persons: [],
      type: "Místo",
    },
    {
      key: "rodinny-sraz-1972",
      name: "Rodinný sraz, Křesetice 1972",
      description: "Dvanáct lidí u dlouhého stolu na zahradě.",
      persons: [
        ...JOSEF_AND_MARIE,
        "vojtech-novotny",
        "helena-novotna",
        "anna-novakova",
        "jiri-novak",
        "petr-novak",
        "eva-novakova",
      ],
      type: "Skupinová",
    },
    {
      key: "krabice-4-bez-popisu",
      name: "Sken z krabice 4",
      persons: [],
      type: null,
    },
  ],
  documents: [
    {
      key: "umrtni-list-2019",
      name: "Úmrtní list 2019",
      fileName: "umrtni-list-2019.pdf",
      persons: ["anna-novakova"],
      type: "Úmrtní list",
    },
    {
      key: "matrika-1934",
      name: "Matrika N 1934, str. 44",
      fileName: "matrika-1934.pdf",
      persons: ["anna-novakova", ...JOSEF_AND_MARIE],
      type: "Rodný list",
    },
  ],
}