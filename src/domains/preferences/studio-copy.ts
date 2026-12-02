import type { Locale } from "@/i18n/locales";
const fr = {
  title: "Votre espace de création",
  intro:
    "Choisissez où configurer les blocs. Ce réglage est associé à votre compte et s’applique au canvas et à la séquence.",
  placement: "Configurer les blocs",
  inline: "Dans le bloc",
  sidebar: "Panneau à droite",
  dialog: "Fenêtre dédiée",
  inlineHint:
    "Écrivez au plus près de votre récit, directement dans le bloc sélectionné.",
  sidebarHint:
    "Gardez le canvas dégagé et modifiez le bloc dans un inspecteur latéral.",
  dialogHint:
    "Ouvrez une fenêtre centrée pour vous concentrer sur une configuration.",
  save: "Enregistrer mes préférences Studio",
  saving: "Enregistrement…",
  saved: "Vos préférences Studio sont enregistrées.",
  unavailable: "Le réglage n’a pas pu être enregistré. Réessayez.",
  invalid: "Choisissez un emplacement proposé.",
  account: "Préférences du Studio",
  hint: "Enregistrement automatique des propriétés.",
  unfinished: "À configurer",
  complete: "Prêt",
  libraryHint: "Double-cliquez sur un bloc ou glissez-le dans votre scène.",
  touchHint: "Touchez un bloc pour l’ajouter à votre scène.",
  drop: "Déposer un bloc ici",
  edit: "Configurer",
  configHint:
    "Les propriétés s’enregistrent automatiquement, même si le bloc reste à compléter.",
  missingConversation:
    "Créez une conversation pour choisir ses participants et l’expéditeur du message.",
  missingVariable:
    "Ajoutez une variable à votre histoire pour pouvoir la sélectionner ici.",
  resources: "Personnages et conversations",
  manageConversations: "Gérer les conversations",
  manageVariables: "Gérer les variables",
  independent:
    "Bloc ajouté séparément : reliez ses sorties pour choisir la suite du récit.",
  editor: "Configuration du bloc",
  search: "Rechercher un type de bloc",
  noResults: "Aucun type de bloc ne correspond.",
  addBefore: "Insérer avant",
  autosave: "Enregistrement automatique",
  showEditor: "Configurer le bloc sélectionné",
};
type Copy = Record<keyof typeof fr, string>;
const en: Copy = {
  title: "Your creative workspace",
  intro:
    "Choose where to configure blocks. This account preference applies to both the canvas and the sequence.",
  placement: "Configure blocks",
  inline: "Inside the block",
  sidebar: "Right sidebar",
  dialog: "Dedicated window",
  inlineHint: "Write directly inside the selected block, close to your story.",
  sidebarHint: "Keep the canvas clear and edit blocks in a side inspector.",
  dialogHint: "Focus on a configuration in a centered window.",
  save: "Save my Studio preferences",
  saving: "Saving…",
  saved: "Your Studio preferences have been saved.",
  unavailable: "The preference could not be saved. Try again.",
  invalid: "Choose one of the available placements.",
  account: "Studio preferences",
  hint: "Properties are saved automatically.",
  unfinished: "To configure",
  complete: "Ready",
  libraryHint: "Double-click a block or drag it into your scene.",
  touchHint: "Tap a block to add it to your scene.",
  drop: "Drop a block here",
  edit: "Configure",
  configHint:
    "Properties are saved automatically, including unfinished configurations.",
  missingConversation:
    "Create a conversation to choose its participants and the message sender.",
  missingVariable: "Add a variable to your story to select it here.",
  resources: "Characters and conversations",
  manageConversations: "Manage conversations",
  manageVariables: "Manage variables",
  independent:
    "Block added separately: connect its outputs to choose what happens next.",
  editor: "Block configuration",
  search: "Search block types",
  noResults: "No block type matches your search.",
  addBefore: "Insert before",
  autosave: "Automatic saving",
  showEditor: "Configure the selected block",
};
export const studioPreferencesCopy = (locale: Locale): Copy =>
  locale === "fr" ? fr : en;
