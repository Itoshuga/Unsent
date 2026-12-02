"use client";
import { useCallback, useEffect, useRef, useState, type Ref } from "react";
import Image from "next/image";
import Link from "next/link";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { Locale } from "@/i18n/locales";
import { homeCopy, type HomeCopy } from "./copy";
function HeroText({
  t,
  locale,
  connected,
  primaryRef,
}: {
  t: HomeCopy;
  locale: Locale;
  connected: boolean;
  primaryRef?: Ref<HTMLAnchorElement>;
}) {
  return (
    <>
      <p className="hero-eyebrow">{t.eyebrow}</p>
      <h1 id="home-title">
        <span>{t.title}</span> <em>{t.titleAccent}</em>
      </h1>
      <p className="hero-intro">{t.intro}</p>
      <div className="hero-actions">
        <Link
          ref={primaryRef}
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
    </>
  );
}
type Phase = "opening" | "playing" | "paused" | "complete";
export function HomeHero({
  locale,
  connected,
}: {
  locale: Locale;
  connected: boolean;
}) {
  const t = homeCopy(locale),
    video = useRef<HTMLVideoElement>(null),
    primary = useRef<HTMLAnchorElement>(null),
    [phase, setPhase] = useState<Phase>("opening"),
    attempt = useRef(0),
    permitted = useRef(false),
    watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearWatchdog = useCallback(() => {
    if (watchdog.current) {
      clearTimeout(watchdog.current);
      watchdog.current = null;
    }
  }, []);
  const finish = useCallback(() => {
    attempt.current++;
    permitted.current = false;
    clearWatchdog();
    video.current?.pause();
    setPhase("complete");
  }, [clearWatchdog]);
  const begin = useCallback(
    (restart = false) => {
      const v = video.current;
      if (!v) return;
      const generation = ++attempt.current;
      permitted.current = true;
      setPhase("opening");
      clearWatchdog();
      if (!v.getAttribute("src")) {
        v.src = window.matchMedia("(max-width: 767px)").matches
          ? "/media/intro-mobile.mp4"
          : "/media/intro-desktop.mp4";
        v.load();
      }
      if (restart && v.readyState >= 1) v.currentTime = 0;
      watchdog.current = setTimeout(() => {
        if (permitted.current && generation === attempt.current) finish();
      }, 7000);
      void v.play().catch(() => {
        if (permitted.current && generation === attempt.current) finish();
      });
    },
    [clearWatchdog, finish],
  );
  useEffect(() => {
    const v = video.current,
      media = window.matchMedia("(prefers-reduced-motion: reduce)"),
      connection = (
        navigator as Navigator & { connection?: { saveData?: boolean } }
      ).connection;
    const reduced = () =>
      media.matches || document.documentElement.dataset.reduceMotion === "true";
    const startup = requestAnimationFrame(() => {
      if (reduced() || connection?.saveData) finish();
      else begin();
    });
    const preferenceChanged = () => {
      if (reduced()) finish();
    };
    media.addEventListener("change", preferenceChanged);
    const observer = new MutationObserver(preferenceChanged);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-reduce-motion"],
    });
    const visibility = () => {
      if (document.visibilityState === "hidden") v?.pause();
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(startup);
      permitted.current = false;
      clearWatchdog();
      media.removeEventListener("change", preferenceChanged);
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      v?.pause();
      v?.removeAttribute("src");
      v?.load();
    };
  }, [begin, finish, clearWatchdog]);
  const complete = phase === "complete";
  return (
    <section className="home-hero" aria-label={t.heroRegion} data-phase={phase}>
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
        playsInline
        preload="none"
        poster="/media/intro-still.webp"
        aria-hidden="true"
        tabIndex={-1}
        disablePictureInPicture
        onEnded={finish}
        onError={finish}
        onPlaying={() => {
          if (!permitted.current) {
            video.current?.pause();
            return;
          }
          clearWatchdog();
          setPhase("playing");
        }}
        onPause={() => setPhase((p) => (p === "complete" ? p : "paused"))}
      />
      <div className="hero-veil" />
      <div className="hero-center">
        <div className="hero-copy" data-visible={complete}>
          <HeroText
            t={t}
            locale={locale}
            connected={connected}
            primaryRef={primary}
          />
        </div>
        <noscript
          dangerouslySetInnerHTML={{
            __html:
              "<style>.home-hero .hero-copy{opacity:1;visibility:visible;transform:none}.home-hero .hero-media-controls{display:none}</style>",
          }}
        />
      </div>
      <div className="hero-bottom">
        <p>{t.heroNote}</p>
        <div className="hero-media-controls">
          <button
            className="hero-video-control"
            type="button"
            disabled={phase === "opening"}
            aria-label={
              complete
                ? t.replayVideo
                : phase === "playing"
                  ? t.pauseVideo
                  : t.resumeVideo
            }
            title={
              complete
                ? t.replayVideo
                : phase === "playing"
                  ? t.pauseVideo
                  : t.resumeVideo
            }
            onClick={() => {
              if (complete) begin(true);
              else if (phase === "playing") video.current?.pause();
              else begin();
            }}
          >
            {complete ? (
              <RotateCcw size={17} />
            ) : phase === "playing" ? (
              <Pause size={17} />
            ) : (
              <Play size={17} />
            )}
            <span>
              {complete
                ? t.replayVideo
                : phase === "playing"
                  ? t.pauseVideo
                  : t.resumeVideo}
            </span>
          </button>
          {!complete && (
            <button
              className="hero-skip"
              type="button"
              onClick={() => {
                finish();
                requestAnimationFrame(() =>
                  primary.current?.focus({ preventScroll: true }),
                );
              }}
            >
              {t.skipVideo}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
