import type { ComponentType } from "react";
import type { PhoneAppProps } from "./apps/contracts";
import { MessagesApp } from "./apps/messages";
import { ContactsApp } from "./apps/contacts";
import { NotificationsApp } from "./apps/notifications";
import { SettingsApp } from "./apps/settings";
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
  Screen: ComponentType<PhoneAppProps>;
}[] = [
  { id: "messages", icon: MessageSquare, Screen: MessagesApp },
  { id: "contacts", icon: Users, Screen: ContactsApp },
  { id: "notifications", icon: Bell, Screen: NotificationsApp },
  { id: "settings", icon: SlidersHorizontal, Screen: SettingsApp },
];
export const appName = (id: PhoneState["screen"], locale: Locale) =>
  playerCopy(locale)[id];
