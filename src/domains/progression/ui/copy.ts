import type { Locale } from "@/i18n/locales";
const fr = {
  saved: "Enregistré sur cet appareil",
  syncing: "Synchronisation en cours…",
  synced: "Synchronisé",
  offline: "Hors connexion — progression conservée sur cet appareil",
  unauthorized: "Reconnectez-vous pour synchroniser cette partie.",
  conflict:
    "Cette partie a avancé sur un autre appareil. Vos choix locaux sont conservés.",
  unavailable:
    "Synchronisation indisponible. Votre progression reste sur cet appareil.",
  retry: "Réessayer la synchronisation",
  remote: "Reprendre la progression distante",
  fork: "Conserver ma progression dans une autre partie",
  export: "Exporter la sauvegarde",
  remoteConfirm:
    "Votre progression locale sera archivée sur cet appareil. Reprendre celle du serveur ?",
  forkNote:
    "La partie d’origine reste disponible. La copie locale continue dans une partie distincte.",
  newRun: "Commencer une nouvelle partie",
  resume: "Reprendre",
  loading: "Chargement des sauvegardes…",
  error:
    "La sauvegarde n’a pas pu être chargée. Aucune progression n’a été effacée.",
  published: "Version publiée",
  back: "Retour aux parties",
  saves: "Mes parties synchronisées",
  local: "Sur cet appareil",
  cloud: "En ligne",
  noRuns: "Aucune partie publiée commencée.",
  update: "Continuer avec les nouveaux chapitres",
  updateSync:
    "Reprenez et synchronisez d’abord cette partie avant d’ajouter les nouveaux chapitres.",
  updateNote:
    "Une mise à jour compatible est disponible. L’ancienne partie sera conservée.",
  updateConfirm:
    "Créer une copie de votre progression avec les nouveaux chapitres ? La partie d’origine restera disponible.",
  noUpdate:
    "La reprise avec cette mise à jour n’est pas disponible pour cette partie. Vous conservez votre version actuelle.",
  withdrawn:
    "Cette version est retirée. Les parties existantes restent accessibles.",
  import: "Importer une sauvegarde",
  importNote:
    "Le fichier sera restauré comme une nouvelle partie. Aucune partie existante ne sera remplacée.",
  importError:
    "Ce fichier ne correspond pas à cette version ou est incompatible.",
  archived: "Archives locales",
  signOutNote:
    "Les parties non synchronisées restent sur cet appareil, réservées à ce compte.",
};
const en: typeof fr = {
  saved: "Saved on this device",
  syncing: "Synchronising…",
  synced: "Synchronised",
  offline: "Offline — progress saved on this device",
  unauthorized: "Sign in again to synchronise this game.",
  conflict:
    "This game progressed on another device. Your local choices are preserved.",
  unavailable: "Synchronisation unavailable. Progress remains on this device.",
  retry: "Retry synchronisation",
  remote: "Resume remote progress",
  fork: "Keep my progress in a separate game",
  export: "Export save",
  remoteConfirm:
    "Local progress will be archived on this device. Resume the server version?",
  forkNote:
    "The original game remains available. Local progress continues in a separate game.",
  newRun: "Start a new game",
  resume: "Resume",
  loading: "Loading saved games…",
  error: "The save could not be loaded. No progress has been deleted.",
  published: "Published version",
  back: "Back to saved games",
  saves: "My synchronised games",
  local: "On this device",
  cloud: "Online",
  noRuns: "No published games started yet.",
  update: "Continue with new chapters",
  updateSync: "Resume and synchronise this game before adding new chapters.",
  updateNote:
    "A compatible update is available. The original game will be preserved.",
  updateConfirm:
    "Create a copy of your progress with the new chapters? The original game will remain available.",
  noUpdate:
    "This update cannot continue this game. Your game stays on its current version.",
  withdrawn:
    "This version has been withdrawn. Existing games remain available.",
  import: "Import save",
  importNote:
    "The file will be restored as a new game. No existing game will be replaced.",
  importError: "This file is incompatible or belongs to a different version.",
  archived: "Local archives",
  signOutNote:
    "Unsynchronised games stay on this device, accessible only to this account.",
};
export const progressionCopy = (locale: Locale) => (locale === "fr" ? fr : en);
