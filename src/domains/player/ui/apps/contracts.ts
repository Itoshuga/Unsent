import type { Locale } from "@/i18n/locales";
import type { PlayerSession } from "../../application/session";
import type { LocalRun } from "../../ports/run-repository";
export interface PhoneAppProps {
  run: LocalRun;
  session: PlayerSession;
  locale: Locale;
  onSound: (on: boolean) => void;
}
