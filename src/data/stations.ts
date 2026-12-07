import type { Station } from "@/lib/types";

export const stations: Station[] = [
  {
    id: "maitri",
    name: "Maitri",
    region: "antarctic",
    established: 1989,
    location: "Schirmacher Oasis, East Antarctica",
    map: { x: 46, y: 22 },
    status: "active",
    summary:
      "India's second Antarctic station, on an ice-free rocky oasis. Year-round base for geology, glaciology, atmospheric and biology programmes.",
  },
  {
    id: "bharati",
    name: "Bharati",
    region: "antarctic",
    established: 2012,
    location: "Larsemann Hills, East Antarctica",
    map: { x: 74, y: 52 },
    status: "active",
    summary:
      "Built from 134 shipping containers on a coastal promontory. Hosts oceanography, ionosphere and coastal geology research.",
  },
  {
    id: "dakshin-gangotri",
    name: "Dakshin Gangotri",
    region: "antarctic",
    established: 1983,
    location: "Princess Astrid Coast, East Antarctica",
    map: { x: 42, y: 17 },
    status: "decommissioned",
    summary:
      "India's first Antarctic station, built during the third expedition. Buried under ice and now used as a supply base.",
  },
  {
    id: "himadri",
    name: "Himadri",
    region: "arctic",
    established: 2008,
    location: "Ny-Ålesund, Svalbard",
    map: { x: 0, y: 0 },
    status: "active",
    summary:
      "India's Arctic research station, studying Arctic glaciers, atmosphere, fjord ecosystems and their links to the Indian monsoon.",
  },
  {
    id: "himansh",
    name: "Himansh",
    region: "himalaya",
    established: 2016,
    location: "Chandra Basin, Lahaul-Spiti",
    map: { x: 0, y: 0 },
    status: "active",
    summary:
      "High-altitude station above 4,000 m monitoring Himalayan glaciers, the 'third pole', and their meltwater contribution.",
  },
];

export const stationById = (id: string) => stations.find((s) => s.id === id);
