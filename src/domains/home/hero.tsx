"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/i18n/locales";
import { homeCopy } from "./copy";

export function HomeHero({
  locale,
  connected,
}: {
  locale: Locale;
  connected: boolean;
}) {
  const t = homeCopy(locale);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    let active = true;
    const updatePlayback = () => {
      const reduced =
        media.matches ||
        document.documentElement.dataset.reduceMotion === "true";
      if (reduced || connection?.saveData) {
        v.pause();
        v.removeAttribute("src");
        v.load();
        return;
      }
      if (document.visibilityState === "hidden") {
        v.pause();
        return;
      }
      if (!v.getAttribute("src")) {
        v.src = window.matchMedia("(max-width: 767px)").matches
          ? "/media/intro-mobile.mp4"
          : "/media/intro-desktop.mp4";
      }
      // The still remains behind the video if autoplay is unavailable.
      void v.play().catch(() => {
        if (active) v.dataset.playing = "false";
      });
    };
    const playing = () => {
      v.dataset.playing = "true";
    };
    const stopped = () => {
      v.dataset.playing = "false";
    };
    v.addEventListener("playing", playing);
    v.addEventListener("emptied", stopped);
    v.addEventListener("error", stopped);
    media.addEventListener("change", updatePlayback);
    const observer = new MutationObserver(updatePlayback);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-reduce-motion"],
    });
    document.addEventListener("visibilitychange", updatePlayback);
    updatePlayback();
    return () => {
      active = false;
      media.removeEventListener("change", updatePlayback);
      observer.disconnect();
      document.removeEventListener("visibilitychange", updatePlayback);
      v.removeEventListener("playing", playing);
      v.removeEventListener("emptied", stopped);
      v.removeEventListener("error", stopped);
      v.pause();
      v.removeAttribute("src");
      v.load();
    };
  }, []);

  return (
    <section className="home-hero" aria-label={t.heroRegion}>
      <Image
        className="hero-still"
        src="/media/intro-still.webp"
        alt=""
        fill
        priority
        unoptimized
        sizes="100vw"
      />
      <video
        ref={video}
        className="hero-video"
        muted
        loop
        playsInline
        preload="none"
        poster="/media/intro-still.webp"
        aria-hidden="true"
        tabIndex={-1}
        disablePictureInPicture
      />
      <div className="hero-veil" aria-hidden="true" />
      <div className="hero-center">
        <div className="hero-copy">
          <p className="hero-eyebrow">{t.eyebrow}</p>
          <h1 id="home-title">
            <span>{t.title}</span> <em>{t.titleAccent}</em>
          </h1>
          <p className="hero-intro">{t.intro}</p>
          <div className="hero-actions">
            <Link
              className="home-button home-button-lime"
              href={`/${locale}/${connected ? "stories" : "sign-up"}`}
            >
              {connected ? t.continue : t.create}
            </Link>
            <Link
              className="home-button home-button-glass"
              href={connected ? `/${locale}/preferences` : "#univers"}
            >
              {connected ? t.preferences : t.discover}
            </Link>
          </div>
        </div>
      </div>
      <div className="hero-bottom">
        <p>{t.heroNote}</p>
      </div>
    </section>
  );
}
