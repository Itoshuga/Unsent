import type { Locale } from "@/i18n/locales";
const fr = {
  apps: "Applications du téléphone",
  latest: "Revenir aux derniers messages",
  enableSound: "Activer le son",
  preview: "Lecture privée",
  simulation: "Simulation",
  privateNote: "Copie privée du brouillon · aucune publication",
  start: "Commencer",
  resume: "Reprendre la session locale",
  restart: "Recommencer avec cette copie",
  savedRevision:
    "Une session locale existe. Elle conserve sa propre copie du récit.",
  loading: "Chargement de la session…",
  home: "Accueil",
  messages: "Messages",
  contacts: "Contacts",
  notifications: "Notifications",
  settings: "Réglages",
  back: "Retour",
  close: "Fermer",
  emptyMessages: "Aucun message pour le moment.",
  emptyNotifications: "Aucune notification non lue.",
  fiction: "Téléphone de fiction",
  choose: "Votre réponse",
  typing: "écrit…",
  pause: "Mettre en pause",
  continue: "Reprendre",
  step: "Avancer d’un événement",
  speed: "Vitesse de simulation",
  newMessages: "Nouveaux messages",
  unreadMessage: "Message non lu",
  older: "Afficher les messages précédents",
  complete: "Fin de cette histoire",
  awaiting: "La suite de cette histoire n’est pas encore disponible.",
  executionError: "L’exécution s’est arrêtée sur une erreur.",
  paused: "Lecture en pause",
  waiting: "En attente du scénario",
  local: "Enregistré sur cet appareil",
  saving: "Enregistrement…",
  storage:
    "L’enregistrement local a échoué. La lecture est suspendue ; votre progression confirmée est conservée.",
  conflict:
    "Cette session a changé dans un autre onglet. Rechargez pour reprendre la version enregistrée.",
  retry: "Réessayer l’enregistrement",
  reload: "Recharger",
  incompatible:
    "Cette copie locale est illisible ou incompatible. Elle n’a pas été effacée.",
  incomplete:
    "Complétez la configuration des blocs signalés dans le Studio avant de lancer la lecture.",
  invalid:
    "Cette partie ne peut pas démarrer. Corrigez les références ou connexions indiquées dans le Studio.",
  textSize: "Taille du texte",
  normal: "Normale",
  large: "Grande",
  reduceMotion: "Réduire les animations",
  sound: "Sons de notification",
  noContacts: "Aucun autre contact dans cette histoire.",
  phone: "Numéro fictif",
  imageError:
    "Cette image privée n’est plus disponible. Réessayez lorsque la connexion est rétablie.",
  inspect: "Débogage",
  variables: "Variables de test",
  apply: "Appliquer en simulation",
  trace: "Blocs parcourus",
  current: "Position actuelle",
  startFrom: "Démarrer depuis",
  story: "Début de l’histoire",
  chapter: "Chapitre",
  scene: "Scène",
  block: "Bloc sélectionné",
  snapshot: "Lancer une nouvelle simulation",
  snapshotNote:
    "La simulation utilise une copie figée des blocs appliqués. Les champs non appliqués n’en font pas partie.",
  testDefaults:
    "Les scènes précédentes ne sont pas jouées : les variables commencent à leur valeur par défaut.",
  exit: "Quitter la lecture",
  notAvailable: "Cette application n’est pas activée par l’auteur.",
  unread: "non lus",
  savedTest:
    "La simulation et la lecture privée ont des sauvegardes distinctes.",
  closed: "La session de compte a été fermée.",
  resetConfirm: "Remplacer la session locale par une nouvelle partie ?",
  soundBlocked:
    "Le son est indisponible dans ce navigateur. La lecture reste possible.",
  noVariables: "Aucune variable active.",
  diagnostics: "Diagnostics",
  tryAgain: "Réessayer",
  defaultValues: "Valeurs initiales",
  saveNeeded:
    "Enregistrez les modifications appliquées avant de lancer une simulation.",
  previewAction: "Tester dans le Player",
};
const en: typeof fr = {
  apps: "Phone applications",
  latest: "Return to latest messages",
  enableSound: "Enable sound",
  preview: "Private play",
  simulation: "Simulation",
  privateNote: "Private draft copy · unpublished",
  start: "Start",
  resume: "Resume local session",
  restart: "Restart with this copy",
  savedRevision: "A local session exists. It keeps its own story snapshot.",
  loading: "Loading session…",
  home: "Home",
  messages: "Messages",
  contacts: "Contacts",
  notifications: "Notifications",
  settings: "Settings",
  back: "Back",
  close: "Close",
  emptyMessages: "No messages yet.",
  emptyNotifications: "No unread notifications.",
  fiction: "Fictional phone",
  choose: "Your reply",
  typing: "is typing…",
  pause: "Pause",
  continue: "Resume",
  step: "Advance one event",
  speed: "Simulation speed",
  newMessages: "New messages",
  unreadMessage: "Unread message",
  older: "Show earlier messages",
  complete: "The end",
  awaiting: "The next part of this story is not available yet.",
  executionError: "Execution stopped on an error.",
  paused: "Playback paused",
  waiting: "Waiting for the story",
  local: "Saved on this device",
  saving: "Saving…",
  storage:
    "Local saving failed. Playback is suspended; your confirmed progress is preserved.",
  conflict:
    "This session changed in another tab. Reload to resume the saved version.",
  retry: "Retry saving",
  reload: "Reload",
  incompatible:
    "This local copy is unreadable or incompatible. It was not deleted.",
  incomplete: "Complete the flagged blocks in Studio before starting playback.",
  invalid:
    "This run cannot start. Fix the indicated references or connections in the Studio.",
  textSize: "Text size",
  normal: "Normal",
  large: "Large",
  reduceMotion: "Reduce motion",
  sound: "Notification sounds",
  noContacts: "No other contacts in this story.",
  phone: "Fictional number",
  imageError:
    "This private image is unavailable. Try again when the connection is restored.",
  inspect: "Debugging",
  variables: "Test variables",
  apply: "Apply in simulation",
  trace: "Visited blocks",
  current: "Current position",
  startFrom: "Start from",
  story: "Story beginning",
  chapter: "Chapter",
  scene: "Scene",
  block: "Selected block",
  snapshot: "Start a new simulation",
  snapshotNote:
    "Simulation uses a frozen copy of applied blocks. Unapplied fields are not included.",
  testDefaults:
    "Earlier scenes are not played: variables start at their defaults.",
  exit: "Exit playback",
  notAvailable: "This application is not enabled by the author.",
  unread: "unread",
  savedTest: "Simulation and private play have separate saves.",
  closed: "The account session was closed.",
  resetConfirm: "Replace this local session with a new run?",
  soundBlocked:
    "Sound is unavailable in this browser. You can continue playing.",
  noVariables: "No active variables.",
  diagnostics: "Diagnostics",
  tryAgain: "Try again",
  defaultValues: "Initial values",
  saveNeeded: "Save applied changes before starting a simulation.",
  previewAction: "Test in Player",
};
export const playerCopy = (locale: Locale) => (locale === "fr" ? fr : en);

export function conversationDiagnostics(
  locale: Locale,
): Readonly<Record<string, string>> {
  return locale === "fr"
    ? {
        "conversation.start_required":
          "Reliez ce bloc à un Début de conversation ou choisissez sa conversation dans le bloc.",
        "conversation.scope_ambiguous":
          "Tous les chemins doivent conduire à la même conversation. Choisissez-la dans le bloc ou ajoutez un Début de conversation juste avant.",
        "message.sender_not_participant":
          "Choisissez un expéditeur parmi les participants de cette conversation.",
        "message.invalid_participant":
          "Choisissez un expéditeur parmi les participants de cette conversation.",
        "choice.player_not_participant":
          "Le joueur doit participer à cette conversation pour pouvoir y répondre.",
        "conversation.missing":
          "Choisissez une conversation de cette histoire.",
      }
    : {
        "conversation.start_required":
          "Connect this block to a Conversation start or choose its conversation in the block.",
        "conversation.scope_ambiguous":
          "Every path into this block needs the same conversation. Choose one in the block or add a Conversation start immediately before it.",
        "message.sender_not_participant":
          "Choose a sender who belongs to this conversation.",
        "message.invalid_participant":
          "Choose a sender who belongs to this conversation.",
        "choice.player_not_participant":
          "The player must participate in this conversation to reply.",
        "conversation.missing": "Choose a conversation from this story.",
      };
}
