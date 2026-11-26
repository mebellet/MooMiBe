import type { Activity } from "./types";

export const DEFAULT_ACTS: Activity[] = (
  [
    ["work", "Arbeit", "briefcase"], ["study", "Lernen", "graduation-cap"], ["read", "Lesen", "book-open"],
    ["sport", "Sport", "dumbbell"], ["walk", "Spaziergang", "footprints"], ["bike", "Radfahren", "bike"],
    ["eat", "Essen", "utensils"], ["cook", "Kochen", "chef-hat"], ["coffee", "Kaffee", "coffee"],
    ["friends", "Freunde treffen", "users"], ["phone", "Telefonieren", "phone"], ["social", "Social Media", "smartphone"],
    ["tv", "Serien / TV", "tv"], ["music", "Musik", "music"], ["games", "Gaming", "gamepad-2"],
    ["shop", "Einkaufen", "shopping-cart"], ["rest", "Ausruhen", "sofa"], ["commute", "Pendeln", "car"],
    ["chores", "Haushalt", "spray-can"], ["nature", "Natur", "trees"], ["meditate", "Meditation", "flower-2"],
    ["creative", "Kreativ sein", "palette"], ["partner", "Partnerschaft", "heart"], ["kids", "Zeit mit Kindern", "baby"],
    ["journal", "Tagebuch", "pen-line"], ["selfcare", "Körperpflege", "bath"], ["doctor", "Arzttermin", "stethoscope"],
    ["care", "Care-Arbeit", "hand-heart"], ["crowd", "Viele Menschen", "ticket"], ["alcohol", "Alkohol", "wine"],
    ["screen", "Bildschirmarbeit", "laptop"], ["nap", "Nickerchen", "bed"],
  ] as const
).map(([id, name, icon]) => ({ id, name, icon }));

/** Icons zur Auswahl für eigene Aktivitäten */
export const ICON_CHOICES = [
  "star", "sparkles", "heart", "smile", "sun", "moon", "cloud", "leaf", "sprout", "flame", "zap", "droplet",
  "dog", "cat", "plane", "house", "church", "guitar", "mic", "camera", "brush", "scissors", "wrench", "hammer",
  "baby", "gift", "party-popper", "pizza", "ice-cream-cone", "cigarette", "pill", "car", "train-front", "waves", "mountain", "tent",
  "puzzle", "dice-5", "headphones", "podcast", "newspaper", "hand-heart", "message-circle", "mail", "calendar", "target", "flag", "circle",
];

export const COMPLAINTS = [
  "Kopfschmerzen", "Bauchschmerzen", "Rückenschmerzen", "Nacken / Verspannung", "Übelkeit", "Erschöpfung",
  "Schwindel", "Regelschmerzen", "Herzrasen", "Erkältung", "Gelenkschmerzen", "Hautreizung",
];

export function allActs(custom: Activity[]): Activity[] {
  return [...DEFAULT_ACTS, ...custom];
}

export function findAct(id: string, custom: Activity[]): Activity {
  return allActs(custom).find((a) => a.id === id) ?? { id, name: "Gelöschte Aktivität", icon: "circle" };
}
