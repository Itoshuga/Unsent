import type { Locale } from "@/i18n/locales";

const fr = {
  navigation: "Navigation principale",
  conceptLink: "L’univers",
  enter: "Mon espace",
  signIn: "Se connecter",
  eyebrow: "Des fictions de l’autre côté de l’écran",
  title: "Tout commence",
  titleAccent: "par un message.",
  intro:
    "Un numéro inconnu. Une confidence à minuit. Une réponse qui change tout.",
  description:
    "Des histoires interactives à vivre à travers un téléphone fictif. Préparez dès maintenant les personnages et les chapitres des vôtres.",
  create: "Entrer dans l’histoire",
  discover: "Découvrir le projet",
  return: "Heureux de vous retrouver.",
  continue: "Retrouver mes histoires",
  preferences: "Mes préférences",
  development: "Un projet indépendant en construction",
  fragment: "Fragment de fiction",
  message: "Tu as gardé mon numéro ?",
  reply: "Je n’ai jamais effacé notre conversation.",
  caption: "Il suffit parfois d’une notification pour que tout recommence.",
  concept: "Un téléphone.\nMille vies possibles.",
  conceptIntro: "Les histoires ne se racontent pas toutes de la même façon.",
  conceptText:
    "Certaines se glissent dans une conversation, s’attardent dans un silence, se cachent derrière une photo. Unsent explore ce territoire : la fiction intime, celle qui tient dans la paume de la main.",
  playTitle: "Vivre l’histoire",
  playText:
    "Recevoir les messages. Apprendre à connaître les personnages. Choisir les mots qui feront la suite. C’est l’expérience de jeu que nous construisons.",
  writeTitle: "Écrire la vôtre",
  writeText:
    "Imaginer des personnages, tisser des conversations, ouvrir d’autres chemins. Notre ambition : vous donner les outils pour raconter, sans avoir à programmer.",
  statusTitle: "L’histoire du projet commence aussi.",
  statusText:
    "Les comptes et la préparation des histoires sont disponibles. Le Studio de rédaction et les histoires jouables sont les prochaines étapes.",
  statusConnected:
    "Votre espace est prêt. Retrouvez vos brouillons, leurs personnages, leurs chapitres et leurs images privées.",
  footer: "Des mots. Des silences. Des conséquences.",
};
type HomeCopy = { [K in keyof typeof fr]: string };
const en: HomeCopy = {
  navigation: "Main navigation",
  conceptLink: "The world",
  enter: "My space",
  signIn: "Sign in",
  eyebrow: "Fiction on the other side of the screen",
  title: "It all starts",
  titleAccent: "with a message.",
  intro:
    "An unknown number. A midnight confession. A reply that changes everything.",
  description:
    "Interactive stories experienced through a fictional phone. Start preparing the characters and chapters of your own.",
  create: "Step into the story",
  discover: "Explore the project",
  return: "Good to have you back.",
  continue: "Return to my stories",
  preferences: "My preferences",
  development: "An independent project taking shape",
  fragment: "A fragment of fiction",
  message: "You kept my number?",
  reply: "I never deleted our conversation.",
  caption:
    "Sometimes all it takes is a notification for everything to begin again.",
  concept: "One phone.\nA thousand possible lives.",
  conceptIntro: "There’s more than one way to tell a story.",
  conceptText:
    "Some unfold in a conversation, linger in a silence, hide behind a photograph. Unsent explores that territory: intimate fiction that fits in the palm of your hand.",
  playTitle: "Live the story",
  playText:
    "Receive the messages. Get to know the characters. Choose the words that shape what happens next. That’s the experience we’re building.",
  writeTitle: "Write your own",
  writeText:
    "Imagine characters, weave conversations, open new paths. Our ambition: give you the tools to tell your stories, without needing to code.",
  statusTitle: "Our own story is just beginning.",
  statusText:
    "Accounts and story preparation are available. The writing Studio and playable stories are the next steps.",
  statusConnected:
    "Your space is ready. Find your drafts, their characters, chapters and private images.",
  footer: "Words. Silences. Consequences.",
};
export const homeCopy = (locale: Locale): HomeCopy =>
  locale === "fr" ? fr : en;
