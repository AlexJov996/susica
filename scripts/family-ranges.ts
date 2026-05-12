// Precise family range definitions from user's PDF breakdown.
// Each range = a sequence of half-pages (left/right of a PDF page) covering
// ONE family's tree diagram + descriptive prose.

export interface FamilyRange {
  id: number;
  halfPages: string[]; // e.g. ["74r", "75l", "75r", "76l"]
}

// Format: "{pageNum}{l|r}"  l=first book page (left half), r=second (right half)
export const FAMILY_RANGES: FamilyRange[] = [
  { id: 1, halfPages: ["74r", "75l", "75r", "76l"] },
  { id: 2, halfPages: ["76r", "77l"] },
  { id: 3, halfPages: ["77l", "77r"] },
  { id: 4, halfPages: ["78l", "78r"] },
  { id: 5, halfPages: ["78r", "79l"] },
  { id: 6, halfPages: ["79l", "79r"] },
  { id: 7, halfPages: ["80l"] },
  { id: 8, halfPages: ["80r"] },
  { id: 9, halfPages: ["81l", "81r", "82l"] },
  { id: 10, halfPages: ["82l", "82r"] },
  { id: 11, halfPages: ["82r", "83l", "83r"] },
  { id: 12, halfPages: ["84r", "85l", "85r", "86l"] },
  { id: 13, halfPages: ["86r", "87l"] },
  { id: 14, halfPages: ["87r", "88l", "88r"] },
  { id: 15, halfPages: ["88r", "89l", "89r"] },
  { id: 16, halfPages: ["90l", "90r", "91l", "91r"] },
  { id: 17, halfPages: ["92l", "92r"] },
  { id: 18, halfPages: ["93l", "93r", "94l"] },
  { id: 19, halfPages: ["94r", "95l"] },
  { id: 20, halfPages: ["95l", "95r"] },
  { id: 21, halfPages: ["96l", "96r"] },
  { id: 22, halfPages: ["97l", "97r"] },
  { id: 23, halfPages: ["98l", "98r"] },
  { id: 24, halfPages: ["99l"] },
  { id: 25, halfPages: ["99r"] },
  { id: 26, halfPages: ["100l"] },
  { id: 27, halfPages: ["100r", "101l"] },
  { id: 28, halfPages: ["101l", "101r"] },
  { id: 29, halfPages: ["101r"] },
  { id: 30, halfPages: ["102l"] },
  { id: 31, halfPages: ["102r", "103l"] },
  { id: 32, halfPages: ["103l", "103r"] },
  { id: 33, halfPages: ["103r", "104l"] },
  { id: 34, halfPages: ["104r"] },
  { id: 35, halfPages: ["105l", "105r"] },
];
