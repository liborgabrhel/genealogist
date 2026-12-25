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

function birth(person: string, date: string, place = "Kutná Hora") {
  return { date, persons: [person], place, type: "birth" }
}

function death(person: string, date: string, place = "Kutná Hora") {
  return { date, persons: [person], place, type: "death" }
}

/**
 * The made-up family of the design canvas, with the names and the years of its tree (11a). It has
 * what a real archive has: a missing parent, a child who died in its first year, a date of every
 * precision (15b), an event nobody said whose it is, photos of nobody known. The Malý family beside
 * it has what the form of a person treats apart (12g): a birth of twins, a death that takes a name, a
 * note and somebody else with it, one that may be another person's too, a birth that is a span, and
 * a man known by his last name alone.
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
    { key: "maly", lastName: "Malý", isAlive: false, parents: [] },
    {
      key: "alois-maly",
      firstName: "Alois",
      lastName: "Malý",
      gender: "male",
      isAlive: false,
      parents: [],
    },
    {
      key: "rozalie-mala",
      firstName: "Rozálie",
      lastName: "Malá",
      gender: "female",
      isAlive: false,
      parents: [],
    },
  ],
  marriages: [
    ["antonin-novotny", "terezie-novotna"],
    ["josef-novotny", "marie-novotna"],
    ["jiri-novak", "anna-novakova"],
  ],
  events: [
    birth("antonin-novotny", "11. 6. 1866", "Křesetice"),
    death("antonin-novotny", "20. 2. 1938", "Křesetice"),
    birth("terezie-novotna", "3. 10. 1872", "Křesetice"),
    death("terezie-novotna", "28. 12. 1949", "Křesetice"),
    birth("vaclav-dvorak", "okolo 1868"),
    {
      ...death("vaclav-dvorak", "1931", "Křesetice"),
      note: "Rok podle úmrtního listu, den a měsíc na dokumentu nečitelné.",
    },
    birth("josef-novotny", "8. 3. 1902", "Křesetice"),
    {
      date: "12. 5. 1923",
      persons: JOSEF_AND_MARIE,
      place: "Kutná Hora, sv. Jakub",
      type: "marriage",
    },
    {
      date: "1938?",
      name: "Odchod do Vídně za prací",
      note: "Podle dopisu z rodinné korespondence, rok odhadnut z kontextu.",
      persons: ["josef-novotny"],
      type: "moving",
    },
    death("josef-novotny", "30. 1. 1978"),
    birth("marie-novotna", "14. 8. 1905"),
    death("marie-novotna", "5. 11. 1989"),
    {
      ...birth("vojtech-novotny", "2. 4. 1924"),
      related: ["marie-novotna"],
    },
    death("vojtech-novotny", "19. 7. 1998"),
    birth("frantisek-novotny", "9. 10. 1926"),
    death("frantisek-novotny", "22. 3. 1991"),
    birth("jaroslav-novotny", "30. 5. 1928"),
    death("jaroslav-novotny", "11. 12. 1996"),
    birth("helena-novotna", "26. 1. 1931"),
    death("helena-novotna", "4. 9. 2018"),
    birth("ludmila-novotna", "7. 2. 1933"),
    {
      ...death("ludmila-novotna", "21. 6. 1933"),
      related: ["marie-novotna"],
    },
    birth("anna-novakova", "14. 3. 1934"),
    {
      date: "9. 1940",
      name: "Nástup do obecné školy: Anna Novotná",
      note: "Obecná škola v Jiráskových sadech, dle školní matriky.",
      persons: ["anna-novakova"],
      place: "Kutná Hora",
      type: "Vzdělání",
    },
    {
      date: "1940–1948",
      name: "Obecná a měšťanská škola: Anna Novotná",
      note: "Školní vysvědčení dochována za roky 1942 a 1946.",
      persons: ["anna-novakova"],
      place: "Kutná Hora",
      type: "Vzdělání",
    },
    {
      date: "1953",
      name: "Nástup do zaměstnání: Anna Novotná",
      note: "Učitelka 1. stupně, podle vzpomínek Evy.",
      persons: ["anna-novakova"],
      place: "Obecná škola, Kutná Hora",
      type: "Zaměstnání",
    },
    {
      date: "1957?",
      note: "Rok odvozen z narození prvního dítěte a korespondence. Přesné datum chybí.",
      persons: ["jiri-novak", "anna-novakova"],
      type: "marriage",
    },
    {
      date: "1972",
      name: "Rodinný sraz v Křeseticích",
      persons: [],
      place: "Křesetice",
      type: "Setkání",
      unrecorded: ["vojtech-novotny", "helena-novotna"],
    },
    death("anna-novakova", "2. 11. 2019", "Praha"),
    birth("karel-novotny", "18. 8. 1936"),
    death("karel-novotny", "6. 5. 2002"),
    birth("bozena-novotna", "1. 12. 1939"),
    {
      date: "neznámé",
      note: "Rok úmrtí nikdo neví.",
      persons: ["bozena-novotna"],
      type: "death",
    },
    birth("jiri-novak", "23. 7. 1930", "Kolín"),
    death("jiri-novak", "15. 2. 2011", "Praha"),
    birth("petr-novak", "27. 4. 1959"),
    {
      ...birth("eva-novakova", "10. 9. 1962", "Praha"),
      related: ["jiri-novak", "anna-novakova"],
    },
    birth("maly", "1838–1842", "Křesetice"),
    death("maly", "1901", "Křesetice"),
    {
      date: "3. 2. 1875",
      name: "Narození dvojčat Malých",
      persons: ["alois-maly", "rozalie-mala"],
      place: "Křesetice",
      type: "birth",
    },
    {
      ...death("alois-maly", "9. 1916", "Halič"),
      name: "Padl na frontě",
      note: "Podle zápisu na pomníku v Křeseticích.",
      related: ["terezie-novotna"],
    },
    {
      ...death("rozalie-mala", "okolo 1950", "Křesetice"),
      unrecorded: ["terezie-novotna"],
    },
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