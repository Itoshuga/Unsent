import type { Locale } from "@/i18n/locales";

const fr = {
  firstTitle: "Commencez votre scène",
  firstHint:
    "Ouvrez une conversation pour écrire les messages de ses participants.",
  writeFirst: "Commencer une conversation",
  chooseOther: "Choisir un autre bloc",
  step: "étape",
  steps: "étapes",
  currentPath: "chemin affiché",
  browse: "Parcourir",
  done: "Terminer",
  organize: "Organiser",
  chooseStart: "Choisir le début de la scène",
  previous: "Précédent",
  next: "Suivant",
  branches: "Branches de cette étape",
  addFirst: "Ajouter la première étape",
  nextMessage: "Écrire le message suivant",
  edit: "Modifier",
  unfinished: "À compléter",
  configureStep: "Configurer cette étape",
  writerConversation:
    "Choisissez les participants de votre première conversation pour écrire ici.",
  placeholder: "Écrivez un message…",
};
const en: Record<keyof typeof fr, string> = {
  firstTitle: "Start your scene",
  firstHint: "Open a conversation to write messages from its participants.",
  writeFirst: "Start a conversation",
  chooseOther: "Choose another block",
  step: "step",
  steps: "steps",
  currentPath: "current path",
  browse: "Browse",
  done: "Done",
  organize: "Organize",
  chooseStart: "Choose where the scene starts",
  previous: "Previous",
  next: "Next",
  branches: "Branches from this step",
  addFirst: "Add the first step",
  nextMessage: "Write the next message",
  edit: "Edit",
  unfinished: "Incomplete",
  configureStep: "Configure this step",
  writerConversation:
    "Choose the participants in your first conversation to start writing here.",
  placeholder: "Write a message…",
};
export const sequenceCopy = (locale: Locale) => (locale === "fr" ? fr : en);
