import type { PhoneAppProps } from "./contracts";
import { playerCopy } from "../copy";
export function SettingsApp({ run, session, locale, onSound }: PhoneAppProps) {
  const { phone } = run,
    t = playerCopy(locale);
  return (
    <div className="phone-settings">
      <label>
        {t.textSize}
        <select
          value={phone.textSize}
          onChange={(e) =>
            void session.phone({
              ...phone,
              textSize: e.target.value === "large" ? "large" : "normal",
            })
          }
        >
          <option value="normal">{t.normal}</option>
          <option value="large">{t.large}</option>
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={phone.reduceMotion}
          onChange={(e) =>
            void session.phone({ ...phone, reduceMotion: e.target.checked })
          }
        />
        {t.reduceMotion}
      </label>
      <label>
        <input
          type="checkbox"
          checked={phone.sound}
          onChange={(e) => onSound(e.target.checked)}
        />
        {t.sound}
      </label>
      <p>{t.fiction}</p>
    </div>
  );
}
