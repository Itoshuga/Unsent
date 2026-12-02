import type { Locale } from "@/i18n/locales";
const fr = {
  design: "Construire votre histoire",
  logic: "Logique et réglages",
  studio: "Ouvrir le Studio",
  player: "Tester dans le Player",
  openScene: "Ouvrir dans le Studio",
  close: "Fermer",
  cancel: "Annuler",
  manage: "Gérer",
  options: "Autres actions",
  metadataIntro:
    "Présentez votre univers et donnez à votre histoire une identité.",
  chaptersIntro:
    "Organisez le récit en chapitres et en scènes, puis écrivez dans le Studio.",
  charactersIntro:
    "Les visages, les voix et les liens qui feront vivre votre histoire.",
  conversationsIntro:
    "Choisissez qui se parle. Les messages se rédigent ensuite dans le Studio.",
  variablesIntro:
    "Gardez en mémoire une information pour faire évoluer le récit selon les choix du joueur.",
  settingsIntro: "Personnalisez l’expérience de lecture et gérez votre projet.",
  identity: "L’identité de l’histoire",
  writing: "Résumé et description",
  discovery: "Genres et contenu",
  reading: "Point de départ",
  language: "Langue de l’histoire",
  genres: "Genres",
  genresHint:
    "Ex. mystere, romance, tranche-de-vie. Séparez les genres par des virgules.",
  tags: "Mots-clés",
  tagsHint:
    "Ex. nuit, enquete, amitie. Séparez les mots-clés par des virgules.",
  warnings: "Avertissements de contenu",
  warningsHint:
    "Un avertissement par ligne. Précisez les thèmes sensibles pour vos lecteurs.",
  entryHint: "La scène dans laquelle commence la lecture.",
  chapter: "chapitre",
  chapters: "chapitres",
  scene: "scène",
  scenes: "scènes",
  participant: "participant",
  participants: "participants",
  noBiography: "Une personnalité qui reste à écrire.",
  playerProtected:
    "Ce personnage est incarné par le joueur. Vous pouvez en choisir un autre dans les paramètres.",
  emptyConversations: "Les premières conversations commencent ici.",
  emptyVariables: "Votre récit n’a pas encore de variables.",
  variableGuide: "Une variable, à quoi ça sert ?",
  variableGuideText:
    "Elle mémorise une information : la confiance d’un personnage, un indice découvert ou le nom choisi par le joueur. Les blocs du Studio peuvent ensuite la lire et la modifier.",
  typeGuide: "Comprendre les types de variables",
  boolean: "Oui / Non",
  integer: "Nombre entier",
  decimal: "Nombre décimal",
  string: "Texte",
  enum: "Liste de valeurs",
  booleanHelp:
    "Un état à deux possibilités. Exemple : un indice a été découvert ou non.",
  integerHelp:
    "Un nombre sans décimales. Exemple : un score de confiance ou un nombre de tentatives.",
  decimalHelp:
    "Un nombre avec des décimales. Exemple : une mesure ou une progression précise.",
  stringHelp: "Un mot ou une phrase. Exemple : le prénom choisi par le joueur.",
  enumHelp:
    "Une valeur parmi une liste que vous définissez. Exemple : discret, neutre, confiant.",
  initial: "Au début",
  scope: "Disponible pour",
  yes: "Oui",
  no: "Non",
  enumValues: "Valeurs possibles",
  enumValuesHint:
    "Une valeur par ligne. Choisissez ensuite celle utilisée au début.",
  variableNameHint:
    "Un nom lisible, par exemple Confiance ou Indice découvert.",
  globalHelp: "Disponible dans toute l’histoire, d’un chapitre à l’autre.",
  characterHelp: "Rattachée au personnage choisi, par exemple sa confiance.",
  sceneHelp: "Rattachée à la scène choisie.",
  chooseValue: "Choisir la valeur de départ",
  emptyText: "Texte vide",
  experience: "Expérience de lecture",
  experienceHint:
    "Choisissez le personnage incarné et les applications disponibles dans le téléphone.",
  projectActions: "Gestion du projet",
  duplicateHint:
    "Créez un brouillon indépendant pour essayer une autre direction.",
  danger: "Supprimer le projet",
  dangerHint:
    "Cette action est définitive. L’histoire, ses chapitres et ses données seront supprimés.",
  projectInfo: "Informations du projet",
  mediaManagement: "Gérer les images importées",
  mediaHint:
    "Retrouvez les images utilisées par les couvertures, avatars et messages. Une image référencée ne peut pas être supprimée.",
  importImage: "Importer une image",
  replaceImage: "Changer l’image",
  reuseImage: "Réutiliser une image",
  removeImage: "Retirer l’image",
  imageHint:
    "JPEG, PNG ou WebP · 10 Mo maximum. Les images sont optimisées automatiquement.",
  imageDescription: "Description de l’image",
  imageDescriptionHint:
    "Décrivez ce que l’on voit pour les lecteurs qui ne peuvent pas voir l’image.",
  imageRights: "Droits d’utilisation",
  imageSource: "Source ou attribution",
  imageLabel: "Nom de l’image",
  imageUploadError:
    "L’image n’a pas pu être importée. Vos saisies sont conservées.",
  imageProcessing: "Optimisation et import de l’image…",
  selectedFile: "Image sélectionnée pour l’import",
  existingImages: "Images déjà importées",
  noImage: "Aucune image",
  privateImage: "Image privée",
  imageDetails: "Informations de l’image",
};
type Copy = { [K in keyof typeof fr]: string };
const en: Copy = {
  design: "Build your story",
  logic: "Logic and settings",
  studio: "Open Studio",
  player: "Test in Player",
  openScene: "Open in Studio",
  close: "Close",
  cancel: "Cancel",
  manage: "Manage",
  options: "More actions",
  metadataIntro: "Introduce your world and give your story its identity.",
  chaptersIntro:
    "Organise your story into chapters and scenes, then write in the Studio.",
  charactersIntro:
    "The faces, voices and connections that bring your story to life.",
  conversationsIntro:
    "Choose who talks to whom. Write the messages in the Studio.",
  variablesIntro:
    "Remember information and let your story respond to the player’s choices.",
  settingsIntro: "Shape the reading experience and manage your project.",
  identity: "Story identity",
  writing: "Summary and description",
  discovery: "Genres and content",
  reading: "Starting point",
  language: "Story language",
  genres: "Genres",
  genresHint:
    "For example: mystery, romance, slice-of-life. Separate genres with commas.",
  tags: "Keywords",
  tagsHint:
    "For example: night, mystery, friendship. Separate keywords with commas.",
  warnings: "Content warnings",
  warningsHint:
    "One warning per line. Let readers know about sensitive topics.",
  entryHint: "The scene where the story begins.",
  chapter: "chapter",
  chapters: "chapters",
  scene: "scene",
  scenes: "scenes",
  participant: "participant",
  participants: "participants",
  noBiography: "A personality waiting to be written.",
  playerProtected:
    "This is the player’s character. You can choose another one in Settings.",
  emptyConversations: "Your first conversations start here.",
  emptyVariables: "Your story has no variables yet.",
  variableGuide: "What is a variable?",
  variableGuideText:
    "It remembers information: a character’s trust, a discovered clue or the player’s chosen name. Studio blocks can then read and change it.",
  typeGuide: "Understanding variable types",
  boolean: "Yes / No",
  integer: "Whole number",
  decimal: "Decimal number",
  string: "Text",
  enum: "List of values",
  booleanHelp:
    "Two possible states. For example: a clue has been found or not.",
  integerHelp:
    "A number without decimals. For example: trust points or remaining attempts.",
  decimalHelp:
    "A number with decimals. For example: a measurement or precise progress.",
  stringHelp: "A word or sentence. For example: the player’s chosen name.",
  enumHelp:
    "One value from a list you define. For example: cautious, neutral, confident.",
  initial: "At the start",
  scope: "Available for",
  yes: "Yes",
  no: "No",
  enumValues: "Possible values",
  enumValuesHint: "One value per line. Then choose the starting value.",
  variableNameHint: "A readable name, such as Trust or Clue found.",
  globalHelp: "Available throughout the story, across all chapters.",
  characterHelp: "Attached to the chosen character, such as their trust.",
  sceneHelp: "Attached to the chosen scene.",
  chooseValue: "Choose the starting value",
  emptyText: "Empty text",
  experience: "Reading experience",
  experienceHint: "Choose the player character and the phone’s available apps.",
  projectActions: "Project management",
  duplicateHint: "Create an independent draft to explore another direction.",
  danger: "Delete project",
  dangerHint:
    "This action is permanent. The story, its chapters and its data will be deleted.",
  projectInfo: "Project information",
  mediaManagement: "Manage imported images",
  mediaHint:
    "Find the images used by covers, avatars and messages. Referenced images cannot be deleted.",
  importImage: "Upload an image",
  replaceImage: "Change image",
  reuseImage: "Reuse an image",
  removeImage: "Remove image",
  imageHint:
    "JPEG, PNG or WebP · up to 10 MB. Automatically compressed to WebP before storage.",
  imageDescription: "Image description",
  imageDescriptionHint:
    "Describe what is visible for readers who cannot see the image.",
  imageRights: "Usage rights",
  imageSource: "Source or attribution",
  imageLabel: "Image name",
  imageUploadError:
    "The image could not be uploaded. Your inputs are preserved.",
  imageProcessing: "Optimising and uploading image…",
  selectedFile: "Image selected for upload",
  existingImages: "Already imported images",
  noImage: "No image",
  privateImage: "Private image",
  imageDetails: "Image details",
};
export const workspaceCopy = (locale: Locale): Copy =>
  locale === "fr" ? fr : en;
