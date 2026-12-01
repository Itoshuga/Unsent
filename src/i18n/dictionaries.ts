import type { Locale } from "./locales";

const fr = {
  meta: {
    title: "Les histoires ont un autre écran",
    description:
      "Unsent prépare un espace pour écrire et vivre des histoires interactives dans un téléphone fictif.",
  },
  common: {
    skip: "Aller au contenu",
    home: "Accueil",
    account: "Mon compte",
    preferences: "Préférences",
    language: "Langue",
    save: "Enregistrer",
    saving: "Enregistrement…",
    back: "Retour à l’accueil",
    retry: "Réessayer",
    workingTitle: "Nom de travail",
    private: "Votre espace personnel",
    signOut: "Se déconnecter",
  },
  home: {
    eyebrow: "Fictions interactives",
    title: "Tout commence\npar un message.",
    intro:
      "Les mots qu’on envoie. Ceux qu’on garde. Et toutes les histoires entre les deux.",
    description:
      "Unsent prépare un espace pour écrire et vivre des histoires à travers un smartphone fictif. L’aventure se construit. Votre compte peut déjà commencer ici.",
    create: "Créer mon compte",
    signIn: "J’ai déjà un compte",
    note: "L’espace de création et les histoires jouables arriveront au fil du développement.",
    asideTitle: "L’autre côté de l’écran.",
    asideText:
      "Une voix dans la nuit. Un silence un peu trop long. Une réponse qui change la suite.",
    asideFooter: "Un espace pour les histoires qui vous répondent.",
  },
  auth: {
    signIn: "Retrouvons le fil.",
    signUp: "Une nouvelle histoire.",
    forgot: "On reprend contact.",
    reset: "Un nouveau départ.",
    signInIntro: "Connectez-vous à votre espace personnel.",
    signUpIntro: "Créez votre compte pour préparer votre espace.",
    forgotIntro:
      "Nous vous enverrons un lien pour choisir un nouveau mot de passe.",
    resetIntro: "Choisissez un mot de passe unique pour protéger votre compte.",
    email: "Adresse e-mail",
    password: "Mot de passe",
    newPassword: "Nouveau mot de passe",
    name: "Nom d’affichage",
    passwordHint: "Au moins 12 caractères. Utilisez un mot de passe unique.",
    submitSignIn: "Se connecter",
    submitSignUp: "Créer mon compte",
    submitForgot: "Recevoir le lien",
    submitReset: "Enregistrer le mot de passe",
    pending: "Un instant…",
    forgotLink: "Mot de passe oublié ?",
    noAccount: "Pas encore de compte ?",
    hasAccount: "Déjà un compte ?",
    signUpLink: "Créer un compte",
    signInLink: "Se connecter",
    recoveryRequired:
      "Ouvrez le lien reçu par e-mail pour choisir votre nouveau mot de passe.",
    unavailable:
      "Les comptes ne sont pas disponibles pour le moment. Réessayez un peu plus tard.",
    checkEmail:
      "Vérifiez votre boîte e-mail pour confirmer votre inscription. Ouvrez le lien dans ce navigateur.",
    resetSent:
      "Si cette adresse possède un compte, un lien de récupération a été envoyé. Ouvrez-le dans ce navigateur.",
    passwordUpdated:
      "Votre mot de passe a été modifié. Vous pouvez vous reconnecter.",
    confirmationSignIn:
      "La connexion automatique n’a pas abouti. Si vous venez de confirmer votre adresse, connectez-vous avec votre e-mail et votre mot de passe ; il n’est pas nécessaire de recréer votre compte.",
    recoveryContextMissing:
      "Cette demande de récupération ne peut pas être reprise dans ce navigateur. Demandez un nouveau lien ici et ouvrez uniquement le dernier e-mail reçu.",
    expired:
      "Ce lien est invalide, a expiré ou a été ouvert dans un autre navigateur. Demandez un nouveau lien et ouvrez-le dans ce navigateur.",
    errors: {
      invalid_email: "Saisissez une adresse e-mail valide.",
      invalid_password:
        "Le mot de passe doit contenir entre 12 et 128 caractères.",
      invalid_name: "Choisissez un nom de 1 à 60 caractères.",
      invalid_credentials: "L’adresse ou le mot de passe est incorrect.",
      email_not_confirmed:
        "Confirmez votre adresse e-mail avant de vous connecter.",
      rate_limited: "Trop de tentatives. Patientez avant de réessayer.",
      unavailable: "Le service est momentanément indisponible. Réessayez.",
      invalid_session: "Votre session a expiré. Reconnectez-vous.",
      save_failed: "La modification n’a pas été enregistrée. Réessayez.",
    },
  },
  account: {
    title: "Votre point de départ.",
    intro:
      "Votre compte est prêt. Vous retrouverez ici votre espace à mesure qu’il prendra forme.",
    profile: "Votre profil",
    nameHelp: "Le nom que vous utiliserez dans votre espace.",
    saved: "Votre nom a été enregistré.",
    email: "Adresse du compte",
    next: "La suite s’écrit.",
    nextText:
      "La création d’histoires et la bibliothèque ne sont pas encore ouvertes. Vos préférences de lecture sont déjà disponibles.",
    preferences: "Personnaliser mon expérience",
  },
  preferences: {
    title: "À votre rythme.",
    intro: "Des préférences conservées dans ce navigateur, sur cet appareil.",
    appearance: "Apparence",
    system: "Suivre l’appareil",
    light: "Clair",
    dark: "Sombre",
    motion: "Réduire les animations",
    motionHelp: "Privilégier les transitions discrètes et les états immédiats.",
    saved: "Préférences enregistrées sur cet appareil.",
    unavailable:
      "Ce navigateur ne permet pas l’enregistrement local. Vos modifications n’ont pas été sauvegardées.",
    conflict:
      "Les préférences ont changé dans un autre onglet. Rechargez la page avant de réessayer.",
    loading: "Chargement de vos préférences…",
  },
  error: {
    title: "Le fil s’est interrompu.",
    description: "Cette page n’a pas pu être chargée. Vous pouvez réessayer.",
    notFound: "Cette page n’existe pas.",
    notFoundText:
      "Le lien a peut-être changé. Retrouvez votre chemin depuis l’accueil.",
  },
};

export type Dictionary = typeof fr;
const en: Dictionary = {
  meta: {
    title: "Stories have another screen",
    description:
      "Unsent is preparing a place to write and experience interactive stories through a fictional phone.",
  },
  common: {
    skip: "Skip to content",
    home: "Home",
    account: "My account",
    preferences: "Preferences",
    language: "Language",
    save: "Save changes",
    saving: "Saving…",
    back: "Back to home",
    retry: "Try again",
    workingTitle: "Working title",
    private: "Your personal space",
    signOut: "Sign out",
  },
  home: {
    eyebrow: "Interactive fiction",
    title: "It all starts\nwith a message.",
    intro: "The words we send. The ones we keep. And every story in between.",
    description:
      "Unsent is preparing a place to write and experience stories through a fictional smartphone. The adventure is taking shape. Your account can start here.",
    create: "Create my account",
    signIn: "I already have an account",
    note: "Story creation and playable stories will arrive as development progresses.",
    asideTitle: "The other side of the screen.",
    asideText:
      "A voice in the night. A silence that lingers. A reply that changes what comes next.",
    asideFooter: "A place for stories that answer back.",
  },
  auth: {
    signIn: "Pick up the thread.",
    signUp: "A new story.",
    forgot: "Let’s reconnect.",
    reset: "A fresh start.",
    signInIntro: "Sign in to your personal space.",
    signUpIntro: "Create an account to prepare your space.",
    forgotIntro: "We’ll send you a link to choose a new password.",
    resetIntro: "Choose a unique password to protect your account.",
    email: "Email address",
    password: "Password",
    newPassword: "New password",
    name: "Display name",
    passwordHint: "At least 12 characters. Use a unique password.",
    submitSignIn: "Sign in",
    submitSignUp: "Create my account",
    submitForgot: "Send recovery link",
    submitReset: "Save password",
    pending: "One moment…",
    forgotLink: "Forgot your password?",
    noAccount: "New here?",
    hasAccount: "Already have an account?",
    signUpLink: "Create an account",
    signInLink: "Sign in",
    recoveryRequired:
      "Open the link in your email to choose your new password.",
    unavailable:
      "Accounts are not available right now. Please try again later.",
    checkEmail:
      "Check your email to confirm your registration. Open the link in this browser.",
    resetSent:
      "If this address has an account, a recovery link has been sent. Open it in this browser.",
    passwordUpdated: "Your password has been updated. You can sign in again.",
    confirmationSignIn:
      "Automatic sign-in could not be completed. If you have just confirmed your email, sign in with your email and password; you do not need to create your account again.",
    recoveryContextMissing:
      "This recovery request cannot be continued in this browser. Request a new link here and open only the latest email you receive.",
    expired:
      "This link is invalid, has expired or was opened in another browser. Request a new link and open it in this browser.",
    errors: {
      invalid_email: "Enter a valid email address.",
      invalid_password: "Your password must contain 12 to 128 characters.",
      invalid_name: "Choose a name between 1 and 60 characters.",
      invalid_credentials: "The email address or password is incorrect.",
      email_not_confirmed: "Confirm your email address before signing in.",
      rate_limited: "Too many attempts. Please wait before trying again.",
      unavailable: "The service is temporarily unavailable. Please try again.",
      invalid_session: "Your session has expired. Please sign in again.",
      save_failed: "Your changes could not be saved. Please try again.",
    },
  },
  account: {
    title: "Your starting point.",
    intro:
      "Your account is ready. Your space will take shape here as development continues.",
    profile: "Your profile",
    nameHelp: "The name you’ll use in your space.",
    saved: "Your name has been saved.",
    email: "Account email",
    next: "The next page is being written.",
    nextText:
      "Story creation and the library are not open yet. Your reading preferences are already available.",
    preferences: "Make yourself at home",
  },
  preferences: {
    title: "At your own pace.",
    intro: "Preferences stored in this browser, on this device.",
    appearance: "Appearance",
    system: "Follow device",
    light: "Light",
    dark: "Dark",
    motion: "Reduce motion",
    motionHelp: "Prefer subtle transitions and immediate changes.",
    saved: "Preferences saved on this device.",
    unavailable:
      "This browser cannot save local data. Your changes have not been saved.",
    conflict:
      "Preferences changed in another tab. Reload the page before trying again.",
    loading: "Loading your preferences…",
  },
  error: {
    title: "The thread was interrupted.",
    description: "This page could not be loaded. You can try again.",
    notFound: "This page does not exist.",
    notFoundText:
      "The link may have changed. Find your way from the home page.",
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return locale === "en" ? en : fr;
}
