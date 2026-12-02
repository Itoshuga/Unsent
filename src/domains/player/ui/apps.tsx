import {
  MessageSquare,
  Users,
  Bell,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import type { PhoneState } from "../model/phone";
import type { Locale } from "@/i18n/locales";
import { playerCopy } from "./copy";
export const phoneApps: readonly {
  id: Exclude<PhoneState["screen"], "home">;
  icon: LucideIcon;
}[] = [
  { id: "messages", icon: MessageSquare },
  { id: "contacts", icon: Users },
  { id: "notifications", icon: Bell },
  { id: "settings", icon: SlidersHorizontal },
];
export const appName = (id: PhoneState["screen"], locale: Locale) =>
  playerCopy(locale)[id];
