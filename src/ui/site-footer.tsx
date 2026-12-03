import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { communityCopy } from "@/domains/community/ui/copy";
import { homeCopy } from "@/domains/home/copy";
import { getCurrentUser } from "@/domains/identity/current-user";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { BrandMark } from "./brand-mark";
import "./site-footer.css";

export async function SiteFooter({ locale }: { locale: Locale }) {
  const { common, auth, account, footer } = getDictionary(locale);
  const home = homeCopy(locale);
  const community = communityCopy(locale);
  const user = await getCurrentUser();
  const root = `/${locale}`;
  const groups = [
    {
      title: footer.explore,
      links: [
        ...(user
          ? [
              { label: community.discover, href: `${root}/community` },
              { label: community.library, href: `${root}/community/library` },
            ]
          : [
              { label: home.conceptLink, href: `${root}#univers` },
              { label: home.studioLink, href: `${root}#studio` },
            ]),
        { label: home.projectLink, href: `${root}#projet` },
      ],
    },
    {
      title: home.enter,
      links: [
        ...(user
          ? [
              { label: account.stories, href: `${root}/stories` },
              { label: footer.games, href: `${root}/progression` },
              { label: common.account, href: `${root}/account` },
            ]
          : [
              { label: auth.signIn, href: `${root}/sign-in` },
              { label: auth.signUp, href: `${root}/sign-up` },
            ]),
        { label: common.preferences, href: `${root}/preferences` },
      ],
    },
  ];

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-identity">
          <Link
            className="site-footer-brand"
            href={root}
            aria-label={`Unsent · ${common.back}`}
          >
            <BrandMark />
            <span>unsent</span>
          </Link>
          <p>{footer.description}</p>
        </div>
        <nav className="site-footer-nav" aria-label={footer.navigation}>
          {groups.map(({ title, links }) => (
            <div key={title}>
              <h2>{title}</h2>
              <ul>
                {links.map(({ label, href }) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <a
          className="site-footer-top"
          href="#page-top"
          aria-label={footer.top}
          title={footer.top}
        >
          <ArrowUp size={18} aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
