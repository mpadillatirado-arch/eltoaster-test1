import { useState, useEffect, useRef, useCallback, lazy, Suspense } from "react";
import { content } from "./content.js";
import { supabase } from "./supabase.js";
import { analyticsEnabled, startAnalytics, trackPage, track, setLanguage } from "./analytics.js";
import { CITIES, RANKINGS } from "./rankings.js";
import lasCulichisLogo from "./assets/clients/las-culichis.jpg";
import padelPalsLogo from "./assets/clients/padel-pals.jpg";
import sushinoLogo from "./assets/clients/sushino.jpg";
import elChakaLogo from "./assets/clients/el-chaka.jpg";
import las15SalsasLogo from "./assets/clients/las-15-salsas.png";
import elMolcajeteLogo from "./assets/clients/el-molcajete.webp";
import elCochoritLogo from "./assets/clients/mariscos-el-cochorit.jpg";
import laKleraLogo from "./assets/clients/tacos-la-klera.jpg";
import marioAvatar from "./assets/mario-avatar.webp";
import marioFace from "./assets/mario-avatar-face.webp";
import posTerminal from "./assets/pos-terminal.webp";
import marioCommunity from "./assets/mario-community.jpg";
import skoolLogo from "./assets/skool-logo.svg";

// The owner panel is only ever opened by one person, so it loads on its own.
const AdminPage = lazy(() => import("./Admin.jsx"));
// The ranking criteria only load when an owner opens them.
const RankingCriteria = lazy(() => import("./RankingCriteria.jsx"));

const CLIENT_LOGOS = {
  "las-culichis": lasCulichisLogo,
  "padel-pals": padelPalsLogo,
  sushino: sushinoLogo,
  "el-chaka": elChakaLogo,
  "las-15-salsas": las15SalsasLogo,
  "el-molcajete": elMolcajeteLogo,
  "el-cochorit": elCochoritLogo,
  "la-klera": laKleraLogo,
};

const EMAIL = "mario@eltoaster.com";
// Desde Zero's channels, the same ones the newsletter shows.
const SOCIALS = [
  ["YouTube", "https://www.youtube.com/@DesdeZeroenUSA",
    "M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15V9l5.8 3-5.8 3Z"],
  ["Instagram", "https://www.instagram.com/desdezeroenusa/",
    "M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3c1.2-.1 1.6-.1 4.8-.1ZM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0Zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9Z"],
  ["TikTok", "https://www.tiktok.com/@desdezeroenusa",
    "M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.7a2.9 2.9 0 0 1-5.2 1.7 2.9 2.9 0 0 1 3.2-4.5V9.4a6.3 6.3 0 0 0-5.4 10.7 6.3 6.3 0 0 0 10.8-4.4V8.7a8.2 8.2 0 0 0 4.8 1.5V6.8a4.8 4.8 0 0 1-1-.1Z"],
  ["Facebook", "https://www.facebook.com/profile.php?id=61590665879779",
    "M24 12a12 12 0 1 0-13.9 11.9v-8.4h-3V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12Z"],
  // Skool has no simple mark, so a bold "S" in a circle, like the newsletter icon.
  ["Skool", "https://www.skool.com/mario-desde-zero-8984/about",
    "M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm.3 4.6c2.3 0 3.9.9 4.8 2.5l-2 1.3c-.6-1-1.5-1.5-2.8-1.5-1.4 0-2.3.6-2.3 1.6 0 1.1.9 1.5 2.8 2.1 2.6.8 4.4 1.8 4.4 4.3 0 2.5-2.1 4.2-5 4.2-2.6 0-4.5-1.1-5.4-3l2.1-1.2c.6 1.2 1.7 1.9 3.3 1.9 1.6 0 2.5-.7 2.5-1.7 0-1.2-1-1.6-3-2.3-2.4-.7-4.2-1.7-4.2-4.1 0-2.4 2-4.1 4.8-4.1Z"],
];
const SKOOL_URL = "https://www.skool.com/mario-desde-zero-8984/about";
const CAL_URL = "https://cal.com/mario-padilla-tirado-hnho7v/15-minutos-chat-free-restaurant-diagnostic";

// The calculator used to be a section of the landing page; old links in sent
// emails and newsletters still point at #calculadora.
if (window.location.hash === "#calculadora") window.location.replace("/calculator");

/* ---------------- helpers ---------------- */

const usd = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.round(n));

const usdCompact = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);

/** Fades a section in the first time it scrolls into view. */
function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  className = "",
  style,
  ...rest
}) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);

  return (
    <Tag
      ref={ref}
      className={`reveal${seen ? " in" : ""}${className ? " " + className : ""}`}
      style={{ transitionDelay: `${delay}ms`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function CalculatorIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <line x1="8" y1="11" x2="8" y2="11" />
      <line x1="12" y1="11" x2="12" y2="11" />
      <line x1="16" y1="11" x2="16" y2="11" />
      <line x1="8" y1="15" x2="8" y2="15" />
      <line x1="12" y1="15" x2="12" y2="15" />
      <line x1="16" y1="15" x2="16" y2="18" />
      <line x1="8" y1="18" x2="12" y2="18" />
    </svg>
  );
}

function Stars({ value }) {
  return (
    <div className="stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          style={{
            color: value >= i - 0.25 ? "var(--orange)" : "var(--line)",
            fontSize: "1rem",
          }}
        >
          ★
        </span>
      ))}
    </div>
  );
}

/* ---------------- sections ---------------- */

/** The signup lives in the footer. Where a footer is on the page, go to it and
 *  put the cursor in the field; elsewhere the link's own #newsletter takes the
 *  visitor to the landing page, which scrolls to it. */
const pagePath = () => window.location.pathname.replace(/\/+$/, "");

/** Landing-page anchors (#empezar, #blog…) only work on the landing page;
 *  from /calculator or /about_me they have to go back to "/" first. */
const homeHref = (hash) => (pagePath() === "" ? hash : "/" + hash);

function goToNewsletter(e) {
  const box = document.getElementById("newsletter");
  if (!box) return;
  e.preventDefault();
  box.scrollIntoView({ behavior: "smooth", block: "center" });
  box.querySelector("input")?.focus({ preventScroll: true });
}

/** The one fixed button on phones, in the thumb zone: the diagnostic. Nothing
 *  else is pinned there, so it stays the main thing to tap. */
function MobileBar({ t }) {
  return (
    <a className="btn mobile-cta" href={homeHref("#empezar")}>
      {t.nav.cta}
    </a>
  );
}

/** "Aprende" in the top bar: opens on hover or click, closes on outside click or Esc. */
function LearnMenu({ label, items, active }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div
      className="nav-drop"
      ref={ref}
      data-open={open}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className={"nav-drop-btn" + (active ? " is-active" : "")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {label}
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div className="nav-drop-panel" role="menu">
        {items.map((i) => (
          <a key={i.href} href={i.href} role="menuitem" onClick={() => setOpen(false)}>
            <strong>
              {i.label}
              {i.isNew && <em className="nav-new">New</em>}
            </strong>
            <small>{i.sub}</small>
          </a>
        ))}
      </div>
    </div>
  );
}

function Nav({ lang, setLang, t }) {
  const [stuck, setStuck] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const on = () => setStuck(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // Close the mobile menu on nav (hash changes) or on resize back to desktop.
  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuOpen(false);
    window.addEventListener("hashchange", close);
    const mq = window.matchMedia("(min-width: 1201px)");
    mq.addEventListener("change", close);
    return () => {
      window.removeEventListener("hashchange", close);
      mq.removeEventListener("change", close);
    };
  }, [menuOpen]);

  const path = pagePath();
  // Home leads on every other page; the landing page itself starts with About me.
  const links = [
    ...(path === "" ? [] : [{ href: "/", label: t.nav.home }]),
    // Opens beside the landing page, so visitors don't lose their place.
    ...(path === "/about_me" ? [] : [{ href: "/about_me", label: t.nav.about, newTab: true }]),
    { href: "/rankings", label: t.nav.rankings },
    { learn: true },
    { href: homeHref("#blog"), label: t.nav.blog },
  ];
  const learnItems = [
    { href: "/comunidad", label: t.nav.learnCommunity, sub: t.nav.learnCommunitySub },
    { href: "/programa-ia", label: t.nav.learnProgram, sub: t.nav.learnProgramSub, isNew: true },
  ];
  const learnActive = ["/comunidad", "/programa-ia"].includes(path);
  const linkProps = (l) =>
    l.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {};

  return (
    <header className="nav" data-stuck={stuck}>
      <div className="wrap nav-in">
        <a className="logo" href={homeHref("#top")}>
          <img className="mark" src={marioFace} alt="" />
          <span className="logo-text">
            El&nbsp;Toaster
            <small>{t.brand.by}</small>
          </span>
        </a>

        <nav className="nav-links">
          {links.map((l) =>
            l.learn ? (
              <LearnMenu key="learn" label={t.nav.learn} items={learnItems} active={learnActive} />
            ) : (
              <a key={l.href} href={l.href} {...linkProps(l)}>
                {l.label}
              </a>
            )
          )}
        </nav>

        <div className="lang" role="group" aria-label="Language / Idioma">
          <button
            type="button"
            aria-pressed={lang === "es"}
            onClick={() => setLang("es")}
          >
            ES
          </button>
          <button
            type="button"
            aria-pressed={lang === "en"}
            onClick={() => setLang("en")}
          >
            EN
          </button>
        </div>

        <a className="btn gray" href="#newsletter" onClick={goToNewsletter}>
          {t.nav.news}
        </a>
        <a className="btn" href={homeHref("#empezar")}>
          {t.nav.cta}
        </a>

        <button
          type="button"
          className="nav-burger"
          aria-label={t.nav.menu}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      {menuOpen && (
        <nav className="nav-mobile" aria-label={t.nav.menu}>
          {links.map((l) =>
            l.learn ? (
              <div key="learn" className="nav-mobile-group">
                <span className="nav-mobile-label">{t.nav.learn}</span>
                {learnItems.map((i) => (
                  <a key={i.href} href={i.href} onClick={() => setMenuOpen(false)}>
                    {i.label}
                    {i.isNew && <em className="nav-new">{lang === "en" ? "New" : "Nuevo"}</em>}
                  </a>
                ))}
              </div>
            ) : (
              <a key={l.href} href={l.href} {...linkProps(l)} onClick={() => setMenuOpen(false)}>
                {l.label}
              </a>
            )
          )}
        </nav>
      )}
    </header>
  );
}

/* Hero dashboard: a sample restaurant's rating climbing, reviews arriving,
   revenue rising. The figures match the calculator (3.8 → 4.5 stars on $1M
   in sales is about $49,000 a year), so the two pages tell the same story. */
const HD_CYCLE = 10000;
const HD_POINTS = [74, 70, 76, 64, 69, 57, 61, 48, 52, 38, 31, 14];
const HD_W = 300;
const HD_H = 110;

const hdEase = (p) => 1 - Math.pow(1 - p, 3);
const hdSpan = (e, start, dur) => hdEase(Math.min(1, Math.max(0, (e - start) / dur)));

/** Drives a looping card animation: `e` is milliseconds into the current
    cycle (counted up for `runMs`), `cycle` keys the remount. */
function useCardLoop(cycleMs, runMs) {
  const [still] = useState(prefersReducedMotion);
  const [cycle, setCycle] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [e, setE] = useState(still ? Infinity : 0);
  const ref = useRef(null);

  // Loop, but only while someone can see it: off screen or in a background
  // tab it holds on the finished picture instead of fading out unseen, and
  // it starts over each time it scrolls into view.
  useEffect(() => {
    if (still) return;
    let visible = true;
    let timer;
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting && !visible) {
        clearTimeout(timer);
        setLeaving(false);
        setCycle((c) => c + 1);
        timer = setTimeout(next, cycleMs);
      }
      visible = en.isIntersecting;
    });
    io.observe(ref.current);
    const next = () => {
      if (!visible || document.hidden) {
        timer = setTimeout(next, 1000);
        return;
      }
      setLeaving(true);
      timer = setTimeout(() => {
        setLeaving(false);
        setCycle((c) => c + 1);
        timer = setTimeout(next, cycleMs);
      }, 600);
    };
    timer = setTimeout(next, cycleMs);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, [still, cycleMs]);

  useEffect(() => {
    if (still) return;
    let raf;
    const t0 = performance.now();
    const tick = (now) => {
      const el = now - t0;
      setE(el);
      if (el < runMs) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cycle, still, runMs]);

  return { still, cycle, leaving, e, ref };
}

function useMediaQuery(query) {
  const [match, setMatch] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}

function HeroDashboard({ t }) {
  const d = t.hero.dash;
  const { still, cycle, leaving, e, ref } = useCardLoop(HD_CYCLE, 5200);

  const rating = 3.8 + 0.7 * hdSpan(e, 200, 2400);
  const line = hdSpan(e, 400, 2800);
  const reviews = Math.round(128 * hdSpan(e, 2400, 1600));
  const visits = Math.round(34 * hdSpan(e, 2600, 1600));
  const revenue = 49000 * hdSpan(e, 2800, 1800);
  const done = e >= 4600;

  const step = HD_W / (HD_POINTS.length - 1);
  const pts = HD_POINTS.map((y, i) => [i * step, y]);
  const path = pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  // Where the line is being drawn right now, for the glowing head.
  const at = line * (pts.length - 1);
  const i0 = Math.min(pts.length - 2, Math.floor(at));
  const f = at - i0;
  const head = [
    pts[i0][0] + (pts[i0 + 1][0] - pts[i0][0]) * f,
    pts[i0][1] + (pts[i0 + 1][1] - pts[i0][1]) * f,
  ];

  return (
    <div
      className={`hero-media hero-dash${leaving ? " leaving" : ""}${still ? " still" : ""}`}
      ref={ref}
      aria-hidden="true"
    >
      <div className="hd-body" key={cycle}>
        <div className="hd-top">
          <span className="hd-place">
            <span className="hd-dot" />
            {d.place}
          </span>
          <span className="hd-sample">{d.sample}</span>
        </div>

        <div className="hd-rating-row">
          <div className="hd-rating">
            <span className="hd-label">{d.rating}</span>
            <b className="hd-score">{rating.toFixed(1)}</b>
            <span className="hd-stars">
              ★★★★★
              <span style={{ width: `${(rating / 5) * 100}%` }}>★★★★★</span>
            </span>
          </div>
          <div className="hd-feed">
            {d.toasts.map((r, i) => (
              <div
                key={i}
                className={`hd-toast${i === d.toasts.length - 1 ? " last" : ""}`}
                style={{ animationDelay: `${600 + i * 2600}ms` }}
              >
                <span className="hd-toast-head">
                  <span className="hd-toast-stars">★★★★★</span>
                  <span className="hd-src">{r.src}</span>
                </span>
                <span className="hd-toast-text">“{r.text}”</span>
              </div>
            ))}
          </div>
        </div>

        <div className="hd-chart">
          <span className="hd-label">{d.chart}</span>
          <span className={`hd-badge${line >= 1 ? " on" : ""}`}>+{usdCompact(49000)}</span>
          <div className="hd-plot">
            <svg viewBox={`0 0 ${HD_W} ${HD_H}`} preserveAspectRatio="none">
              <defs>
                <linearGradient id="hdFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#ff4c00" stopOpacity="0.45" />
                  <stop offset="1" stopColor="#ff4c00" stopOpacity="0" />
                </linearGradient>
                <clipPath id="hdClip">
                  {/* Padded so the line's rounded ends and glow aren't cut off. */}
                  <rect x="-8" y="-12" width={HD_W * line + 8} height={HD_H + 24} />
                </clipPath>
              </defs>
              {[28, 55, 82].map((y) => (
                <line key={y} className="hd-grid" x1="0" x2={HD_W} y1={y} y2={y} />
              ))}
              <path
                d={`${path} L${HD_W} ${HD_H} L0 ${HD_H} Z`}
                fill="url(#hdFill)"
                clipPath="url(#hdClip)"
              />
              <path className="hd-line" d={path} clipPath="url(#hdClip)" />
            </svg>
            {/* Kept outside the stretched SVG so the dot stays round. */}
            <span
              className={`hd-head${line >= 1 ? " peak" : ""}`}
              style={{ left: `${(head[0] / HD_W) * 100}%`, top: `${(head[1] / HD_H) * 100}%` }}
            />
          </div>
        </div>

        <div className="hd-metrics">
          <div className="hd-metric">
            <b>+{reviews}</b>
            <span>{d.newReviews}</span>
          </div>
          <div className="hd-metric">
            <b>+{visits}%</b>
            <span>{d.visits}</span>
          </div>
          <div className={`hd-metric hot${done ? " landed" : ""}`}>
            <b>+{usd(revenue)}</b>
            <span>{d.revenue}</span>
            {done && (
              <span className="hd-pips">
                {["$", "★", "$", "★", "$", "★"].map((c, i) => (
                  <i key={i}>{c}</i>
                ))}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Hero({ t }) {
  return (
    <section className="hero" id="top">
      <div className="hero-glow" aria-hidden="true" />
      <div className="wrap hero-grid">
        {/* Phones and tablets: the chart comes first, so the pill goes above it. */}
        <div className="hero-top-row">
          <p className="hero-brand hero-brand-top">
            <span aria-hidden="true" />
            {t.brand.pill}
          </p>
          {/* Phones only: the nav has no room for it there. */}
          <a className="btn gray hero-news" href="#newsletter" onClick={goToNewsletter}>
            {t.nav.news}
          </a>
        </div>
        <HeroDashboard t={t} />
        <Reveal className="hero-copy">
          {/* Visitors arrive from Desde Zero's socials: say where they landed. */}
          <p className="hero-brand hero-brand-copy">
            <span aria-hidden="true" />
            {t.brand.pill}
          </p>
          <p className="eyebrow">{t.hero.eyebrow}</p>
          <h1>
            {t.hero.h1a} <span className="hand">{t.hero.h1b}</span>
          </h1>
          <p className="lede">{t.hero.lede}</p>

          <p className="hero-calc-note">{t.hero.calcNote}</p>
          <div className="hero-cta">
            <a className="btn green" href="/calculator">
              <CalculatorIcon />
              {t.hero.cta2}
            </a>
          </div>

          <div className="trust">
            <span>
              <b>✓</b> {t.hero.t1}
            </span>
            <span>
              <b>✓</b> {t.hero.t2}
            </span>
            <span>
              <b>✓</b> {t.hero.t3}
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Stats({ t }) {
  return (
    <div className="stats-band">
      <div className="wrap stats">
        {t.stats.map((s, i) => (
          <Reveal key={i} className="stat" delay={i * 70}>
            <div className="n">{s.n}</div>
            <div className="l">{s.l}</div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

/* What the problem costs, as a chart: twelve months of sales, each with the
   slice that walked out on top, and the rating sliding under the category
   average. 4.3 → 3.8 on $1M in sales is about $35,000 a year by the same
   formula as the calculator. Light card, unlike the dark hero dashboard. */
const PC_CYCLE = 10000;
const PC_BARS = [58, 54, 62, 66, 70, 76, 73, 68, 63, 66, 72, 80];
const pcPos = (r) => `${((r - 3) / 2) * 100}%`;

function ProblemChart({ t }) {
  const d = t.problem.leak;
  const { still, cycle, leaving, e, ref } = useCardLoop(PC_CYCLE, 4800);

  // Linear, so the total adds up month by month as the bars land.
  const lost = 35000 * Math.min(1, Math.max(0, (e - 300) / 3340));
  const rating = 4.3 - 0.5 * hdSpan(e, 600, 2600);
  const done = e >= 3700;

  return (
    <div className={`pc${leaving ? " leaving" : ""}${still ? " still" : ""}`} ref={ref} aria-hidden="true">
      <div className="pc-body" key={cycle}>
        <div className="pc-top">
          <span className="pc-place">
            <span className="pc-dot" />
            {d.place}
          </span>
          <span className="pc-chip">{d.sample}</span>
        </div>

        <div className={`pc-big${done ? " landed" : ""}`}>−{usd(lost)}</div>
        <p className="pc-sub">{d.lost}</p>

        <div className="pc-chart">
          {PC_BARS.map((h, i) => {
            const g = hdSpan(e, 300 + i * 240, 700);
            return (
              <div className="pc-col" key={i}>
                <span className="pc-sold" style={{ height: `${h * g}%` }} />
                <span className="pc-gone" style={{ bottom: `${h * g}%`, height: `${16 * g}%` }} />
                <span className="pc-m">{d.months[i]}</span>
              </div>
            );
          })}
        </div>
        <div className="pc-legend">
          <span>
            <i className="sold" />
            {d.sold}
          </span>
          <span>
            <i className="gone" />
            {d.gone}
          </span>
        </div>

        <div className="pc-gauge">
          <div className="pc-gauge-head">
            <span>{d.rating}</span>
            <b>
              {rating.toFixed(1)} <em>★</em>
            </b>
          </div>
          <div className="pc-track">
            <span className="pc-gap" style={{ left: pcPos(rating), width: `${((4.3 - rating) / 2) * 100}%` }} />
            <span className="pc-you" style={{ left: pcPos(rating) }} />
            <span className="pc-avg" style={{ left: pcPos(4.3) }}>
              <small>
                {d.avg} 4.3
              </small>
            </span>
          </div>
          <div className="pc-scale">
            <span>3.0</span>
            <span>4.0</span>
            <span>5.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Problem({ t }) {
  // Desktop only: on phones the section stays text, as before.
  const wide = useMediaQuery("(min-width: 1000px)");
  return (
    <section id="problema">
      <div className="wrap">
        <div className="problem-top">
          <Reveal className="sec-head">
            <p className="eyebrow">{t.problem.eyebrow}</p>
            <h2>{t.problem.h2}</h2>
            <p className="lede">{t.problem.lede}</p>
          </Reveal>
          {wide && (
            <Reveal className="problem-visual" delay={120}>
              <ProblemChart t={t} />
            </Reveal>
          )}
        </div>

        <div className="problems">
          {t.problem.items.map((it, i) => (
            <Reveal key={i} className="problem" delay={i * 80}>
              <div className="num">0{i + 1}</div>
              <div>
                <h3>{it.h}</h3>
                <p>{it.p}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- calculator page (/calculator) ---------------- */

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Confetti and coins exploding out of (x, y), drawn on a throwaway canvas. */
function burst(x, y) {
  if (prefersReducedMotion()) return;
  const canvas = document.createElement("canvas");
  canvas.className = "burst-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  const colors = ["#ff4c00", "#ff6a2e", "#ffb800", "#ffd76a", "#d63e00", "#0d0d0d"];
  const parts = Array.from({ length: 110 }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 5 + Math.random() * 11;
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 5,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.45,
      w: 5 + Math.random() * 6,
      h: 9 + Math.random() * 9,
      color: colors[i % colors.length],
      coin: i % 7 === 0,
    };
  });

  const life = 1900;
  const start = performance.now();
  const frame = (now) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.max(0, 1 - elapsed / life);
    for (const p of parts) {
      p.vy += 0.32;
      p.vx *= 0.986;
      p.vy *= 0.986;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.spin;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.coin) {
        ctx.fillStyle = "#ffb800";
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#9a5a00";
        ctx.font = "800 13px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("$", 0, 1);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (elapsed < life) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

const CALC_RATINGS = Array.from({ length: 25 }, (_, i) => +(2.5 + i * 0.1).toFixed(1)); // 2.5–4.9
const CALC_REVENUES = [250000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 5000000];
const CALC_UNLOCK_KEY = "calcUnlocked";

/** Name, email and cell phone before the calculator opens. Remembered in this
 *  browser so a returning visitor goes straight in. */
function CalculatorGate({ t, lang, onUnlock }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [state, setState] = useState("idle"); // idle | sending | error
  const [phoneError, setPhoneError] = useState(false);
  // Optional and off by default: the calculator itself never signs anyone up.
  const [news, setNews] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (state === "sending") return;
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setPhoneError(true);
      return;
    }
    setPhoneError(false);
    if (!supabase) {
      setState("error");
      return;
    }
    setState("sending");
    const name = form.name.trim();
    const { error } = await supabase.from("calculator_leads").insert([
      { name, email: form.email.trim(), phone: form.phone.trim(), preferred_language: lang },
    ]);
    if (error) {
      setState("error");
      return;
    }
    const first = name.split(/\s+/)[0];
    try {
      localStorage.setItem(CALC_UNLOCK_KEY, first);
    } catch {
      /* storage unavailable — they still get in for this visit */
    }
    // Only with the box ticked do they join the newsletter list.
    if (news) {
      supabase.functions
        .invoke("newsletter-subscribe", { body: { email: form.email.trim(), lang, source: "calculator" } })
        .catch(() => {});
    }
    track("generate_lead", { form: "calculator", newsletter_opt_in: news, site_language: lang });
    onUnlock(first);
  }

  return (
    <Reveal className="form-card calc-gate">
      <h2 className="calc-gate-title">{t.calcPage.gateTitle}</h2>
      <p className="calc-gate-lede">{t.calcPage.gateLede}</p>
      <form onSubmit={submit}>
        {state === "error" && (
          <div className="alert err" role="alert">
            {t.calcPage.gateError}
          </div>
        )}
        <div className="inp">
          <label htmlFor="cg-name">{t.calcPage.name}</label>
          <input id="cg-name" required autoComplete="name" value={form.name} onChange={set("name")} />
        </div>
        <div className="inp">
          <label htmlFor="cg-email">{t.calcPage.email}</label>
          <input
            id="cg-email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
          />
        </div>
        <div className="inp">
          <label htmlFor="cg-phone">{t.calcPage.phone}</label>
          <input
            id="cg-phone"
            type="tel"
            required
            inputMode="tel"
            autoComplete="tel"
            placeholder={t.calcPage.phonePlaceholder}
            aria-invalid={phoneError || undefined}
            aria-describedby={phoneError ? "cg-phone-err" : undefined}
            value={form.phone}
            onChange={set("phone")}
          />
          {phoneError && (
            <p id="cg-phone-err" className="inp-note warn">
              {t.calcPage.phoneError}
            </p>
          )}
        </div>
        <div className="inp consent">
          <label htmlFor="cg-news" className="checkbox-label">
            <input id="cg-news" type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} />
            <span>{t.calcPage.newsOptIn}</span>
          </label>
        </div>
        <button className="btn" type="submit" disabled={state === "sending"}>
          {state === "sending" ? t.calcPage.unlocking : t.calcPage.unlock}
        </button>
        <p className="formnote">
          {t.calcPage.gateNote} <a href="/#privacy">{t.calcPage.privacy}</a>
        </p>
      </form>
    </Reveal>
  );
}

function CalculatorTool({ t, lang, name }) {
  const [current, setCurrent] = useState("");
  const [target, setTarget] = useState("");
  const [revenue, setRevenue] = useState("");
  // Totals stay hidden until the button is pressed; editing any input hides
  // them again, so a number on screen always matches the inputs above it.
  const [result, setResult] = useState(null);
  const [shown, setShown] = useState(0);
  const [pop, setPop] = useState(0);
  const resultRef = useRef(null);
  const bigRef = useRef(null);

  const targets = CALC_RATINGS.concat(5).filter((r) => current === "" || r > +current);
  const ready = current !== "" && target !== "" && revenue !== "";

  const change = (setter) => (e) => {
    setter(e.target.value);
    setResult(null);
  };

  function calculate(e) {
    e.preventDefault();
    if (!ready) return;
    // The target list only offers ratings above the current one, so delta > 0.
    const delta = +target - +current;
    track("calculator_run", { rating_from: +current, rating_to: +target, site_language: lang });
    setResult({
      lo: +revenue * delta * 0.05,
      mid: +revenue * delta * 0.07,
      hi: +revenue * delta * 0.09,
    });
  }

  const explode = () => {
    const r = bigRef.current?.getBoundingClientRect();
    if (!r) return;
    burst(r.left + r.width / 2, r.top + r.height / 2);
    setPop((n) => n + 1);
  };

  // Count up from zero, then let it explode.
  useEffect(() => {
    setShown(0);
    setPop(0);
    if (!result) return;
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (prefersReducedMotion()) {
      setShown(result.mid);
      return;
    }
    let raf;
    const duration = 1400;
    const delay = 350;
    const start = performance.now() + delay;
    const tick = (now) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      setShown(result.mid * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
      else explode();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [result]);

  return (
    <div className="calc">
      <Reveal className="calc-panel">
        <form onSubmit={calculate}>
          <p className="calc-hello">{t.calcPage.fill}</p>

          <div className="field">
            <label htmlFor="cur">
              {t.calc.rating}
              {current !== "" && <Stars value={+current} />}
            </label>
            <div className="inp">
              <select id="cur" required value={current} onChange={(e) => {
                const v = e.target.value;
                setCurrent(v);
                if (target !== "" && +target <= +v) setTarget("");
                setResult(null);
              }}>
                <option value="" disabled>{t.calcPage.ratingHint}</option>
                {CALC_RATINGS.map((r) => (
                  <option key={r} value={r}>{r.toFixed(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="rev">{t.calc.revenue}</label>
            <div className="inp">
              <select id="rev" required value={revenue} onChange={change(setRevenue)}>
                <option value="" disabled>{t.calcPage.revenueHint}</option>
                {CALC_REVENUES.map((v) => (
                  <option key={v} value={v}>{usdCompact(v)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="tgt">
              {t.calc.target}
              {target !== "" && <Stars value={+target} />}
            </label>
            <div className="inp">
              <select id="tgt" required value={target} onChange={change(setTarget)}>
                <option value="" disabled>{t.calcPage.ratingHint}</option>
                {targets.map((r) => (
                  <option key={r} value={r}>{r.toFixed(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <button className="btn btn-lg calc-go" type="submit" disabled={!ready}>
            {t.calcPage.calculate}
          </button>
        </form>
      </Reveal>

      <div className={`result${result ? " revealed" : ""}`} ref={resultRef}>
        <p className="eyebrow">{t.calcPage.resultLabel}</p>

        {!result && (
          <div className="big calc-locked" aria-hidden="true">
            $ ? ? ?
          </div>
        )}

        {result && (
          <>
            <button
              type="button"
              ref={bigRef}
              key={pop}
              className={`big calc-number${pop ? " pop" : ""}`}
              onClick={explode}
              aria-label={usd(result.mid)}
            >
              {usd(shown)}
            </button>
            <p className="calc-tap">{t.calcPage.tapAgain}</p>
            <p
              className="range"
              dangerouslySetInnerHTML={{ __html: t.calcPage.lostLine(usd(result.lo), usd(result.hi)) }}
            />
            <div className="calc-cta">
              <a className="btn" href="/#empezar">
                {t.calcPage.cta}
              </a>
              <p>{t.calcPage.ctaLede}</p>
            </div>
          </>
        )}


        <p className="note">{t.calc.note}</p>
      </div>
    </div>
  );
}

const DEMO_ROLES = ["owner_switching", "opening_new", "manager", "toast_customer", "other"];

/** eltoaster.com/demo: a POS demo request. Saved in demo_requests; a trigger
 *  emails Mario. */
function DemoPage({ t, lang }) {
  const d = t.demo;
  const [form, setForm] = useState({ name: "", email: "", phone: "", business: "", zip: "", role: "" });
  const [state, setState] = useState("idle"); // idle | sending | done | error
  const [bad, setBad] = useState({});
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    const prev = document.title;
    document.title = `${d.eyebrow} · ${t.brand.full}`;
    return () => {
      document.title = prev;
    };
  }, [d, t]);

  async function submit(e) {
    e.preventDefault();
    if (state === "sending") return;
    const digits = form.phone.replace(/\D/g, "");
    const errs = {
      phone: digits.length < 10 || digits.length > 15,
      zip: !/^\d{5}$/.test(form.zip.trim()),
    };
    setBad(errs);
    if (errs.phone || errs.zip) return;
    if (!supabase) return setState("error");
    setState("sending");
    const { error } = await supabase.from("demo_requests").insert([
      {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        business_name: form.business.trim(),
        zip_code: form.zip.trim(),
        role: form.role,
        preferred_language: lang,
      },
    ]);
    if (error) return setState("error");
    track("generate_lead", { form: "pos_demo", role: form.role, site_language: lang });
    setState("done");
  }

  return (
    <section className="demo-page">
      <div className="wrap form-grid">
        <Reveal className="sec-head demo-head">
          <p className="eyebrow">{d.eyebrow}</p>
          <h1 className="calc-h1">{d.h1}</h1>
          <p className="lede">{d.lede}</p>
          <ul className="demo-points">
            {d.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Reveal>

        <Reveal className="form-card demo-card">
          {state === "done" ? (
            <div className="demo-done" role="status">
              <h2>{d.doneTitle}</h2>
              <p>{d.doneText}</p>
              <a className="btn ghost" href="/">{d.back}</a>
            </div>
          ) : (
            <form onSubmit={submit} noValidate={false}>
              <h2 className="demo-card-title">{d.formTitle}</h2>
              {state === "error" && (
                <div className="alert err" role="alert">{d.error}</div>
              )}
              <div className="inp">
                <label htmlFor="dm-name">{d.name}</label>
                <input id="dm-name" required maxLength={120} autoComplete="name" value={form.name} onChange={set("name")} />
              </div>
              <div className="inp">
                <label htmlFor="dm-email">{d.email}</label>
                <input id="dm-email" type="email" required maxLength={200} autoComplete="email" value={form.email} onChange={set("email")} />
              </div>
              <div className="inp">
                <label htmlFor="dm-phone">{d.phone}</label>
                <input
                  id="dm-phone"
                  type="tel"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={30}
                  placeholder={t.calcPage.phonePlaceholder}
                  aria-invalid={bad.phone || undefined}
                  value={form.phone}
                  onChange={set("phone")}
                />
                {bad.phone && <p className="inp-note warn">{d.phoneError}</p>}
              </div>
              <div className="inp">
                <label htmlFor="dm-business">{d.business}</label>
                <input id="dm-business" required maxLength={160} autoComplete="organization" value={form.business} onChange={set("business")} />
              </div>
              <div className="inp">
                <label htmlFor="dm-zip">{d.zip}</label>
                <input
                  id="dm-zip"
                  required
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  aria-invalid={bad.zip || undefined}
                  value={form.zip}
                  onChange={set("zip")}
                />
                {bad.zip && <p className="inp-note warn">{d.zipError}</p>}
              </div>
              <div className="inp">
                <label htmlFor="dm-role">{d.role}</label>
                <select id="dm-role" required value={form.role} onChange={set("role")}>
                  <option value="" disabled>{d.roleHint}</option>
                  {DEMO_ROLES.map((r) => (
                    <option key={r} value={r}>{d.roles[r]}</option>
                  ))}
                </select>
              </div>
              <button className="btn btn-lg demo-submit" type="submit" disabled={state === "sending"}>
                {state === "sending" ? d.sending : d.submit}
              </button>
              <p className="formnote">
                {d.note} <a href="/#privacy">{t.calcPage.privacy}</a>
              </p>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}

function CalculatorPage({ t, lang }) {
  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem(CALC_UNLOCK_KEY) || "";
    } catch {
      return "";
    }
  });

  // This page lives at /calculator, but every in-page link on the site is a
  // bare #anchor meant for the landing page. A <base> makes them resolve to
  // "/#anchor" here, so the shared nav and footer keep working unchanged.
  useEffect(() => {
    const base = document.createElement("base");
    base.href = "/";
    document.head.prepend(base);
    return () => base.remove();
  }, []);

  useEffect(() => {
    const prev = document.title;
    document.title = `${t.calcPage.eyebrow} · ${t.brand.full}`;
    return () => {
      document.title = prev;
    };
  }, [t]);

  const head = (
    <Reveal className="sec-head">
      <p className="eyebrow">{t.calcPage.eyebrow}</p>
      <h1 className="calc-h1">{t.calcPage.h1}</h1>
      <p className="lede">{t.calcPage.lede}</p>
    </Reveal>
  );

  return (
    <section className="calc-page">
      {name ? (
        <div className="wrap">
          {head}
          <CalculatorTool t={t} lang={lang} name={name} />
        </div>
      ) : (
        <div className="wrap form-grid calc-locked-grid">
          {head}
          <CalculatorGate t={t} lang={lang} onUnlock={setName} />
        </div>
      )}
    </section>
  );
}

function Diagnostic({ t }) {
  return (
    <section id="diagnostico">
      <div className="wrap">
        <Reveal className="sec-head">
          <p className="eyebrow">{t.diag.eyebrow}</p>
          <h2>{t.diag.h2}</h2>
          <p className="lede">{t.diag.lede}</p>
        </Reveal>

        <div className="bento">
          {t.diag.cards.map((c, i) => (
            <Reveal
              key={i}
              className={`card${i === 0 || i === t.diag.cards.length - 1 ? " wide" : ""}`}
              delay={i * 60}
            >
              <div className="ic" aria-hidden="true">
                {c.i}
              </div>
              <h3>{c.h}</h3>
              <p>{c.p}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Steps({ t }) {
  return (
    <section id="como">
      <div className="wrap">
        <Reveal className="sec-head">
          <p className="eyebrow">{t.steps.eyebrow}</p>
          <h2>{t.steps.h2}</h2>
        </Reveal>

        <div className="steps">
          {t.steps.items.map((s, i) => (
            <Reveal key={i} className="step" delay={i * 90}>
              <h3>{s.h}</h3>
              <p>{s.p}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Mario explaining the offer himself. Never autoplays: it has sound, so the
 *  visitor starts it. preload="none" keeps its 9MB off the page until then. */
function VideoIntro({ t }) {
  return (
    <section className="video-sec" id="video">
      <div className="wrap video-grid">
        <Reveal className="sec-head video-copy">
          <p className="eyebrow">{t.video.eyebrow}</p>
          <h2>{t.video.h2}</h2>
          <p className="lede">{t.video.lede}</p>
          <a className="btn" href="#empezar">
            {t.video.cta}
          </a>
          {t.video.note && <p className="video-note">{t.video.note}</p>}
        </Reveal>

        <Reveal className="video-frame" delay={90}>
          <video
            controls
            playsInline
            preload="none"
            poster="/video/diagnostico-poster.jpg"
            aria-label={t.video.label}
          >
            <source src="/video/diagnostico.mp4" type="video/mp4" />
          </video>
        </Reveal>
      </div>
    </section>
  );
}

/** Silent kitchen loop behind the mid-page band. Decoration only, so it waits
 *  until the band is near the viewport and is skipped for reduced motion. */
function AmbientVideo() {
  const ref = useRef(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShow(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="midcta-bg" ref={ref} aria-hidden="true">
      {show && (
        <video
          // React sets `muted` as a property, not the attribute iOS Safari
          // checks before allowing autoplay, so set both and start it by hand.
          ref={(el) => {
            if (!el) return;
            el.defaultMuted = true;
            el.muted = true;
            el.play().catch(() => {});
          }}
          autoPlay
          muted
          loop
          playsInline
          poster="/video/cocina-poster.jpg"
        >
          <source src="/video/cocina.mp4" type="video/mp4" />
        </video>
      )}
    </div>
  );
}

function MidCta({ t }) {
  return (
    <section className="midcta">
      <AmbientVideo />
      <div className="wrap midcta-in">
        <Reveal as="h2">{t.midCta.h}</Reveal>
        <Reveal delay={80}>
          <a className="btn" href="#empezar">
            {t.midCta.cta}
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function Clients({ t }) {
  return (
    <section id="clientes">
      <div className="wrap">
        <Reveal className="sec-head">
          <p className="eyebrow">{t.clients.eyebrow}</p>
          <h2>{t.clients.h2}</h2>
          <p className="lede">{t.clients.lede}</p>
        </Reveal>

        <div className="clients-grid">
          {t.clients.items.map((c, i) => (
            <Reveal key={i} className="client-card" delay={i * 70}>
              <a href={c.url} target="_blank" rel="noopener noreferrer" aria-label={c.name}>
                <img src={CLIENT_LOGOS[c.key]} alt={c.name} loading="lazy" />
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Curated hospitality-industry articles. Rows live in the blog_posts table so
 *  new pieces can be added from the Supabase dashboard without a redeploy. */
const fmtDate = (d, lang) =>
  new Date(d).toLocaleDateString(lang === "en" ? "en-US" : "es-MX", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const POSTS_PER_PAGE = 6;

/** Mario's own posts (anything that is not outside news) carry Mario's
 *  face and name, so they read as his and not as a relayed story. */
const isOwnPost = (p) => Boolean(p.kind) && p.kind !== "news";

function Blog({ t, lang, page }) {
  const [posts, setPosts] = useState(null); // null while loading
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (!supabase) {
      setPosts([]);
      return;
    }
    let cancelled = false;

    supabase
      .from("blog_posts")
      .select("id,kind,title,teaser,excerpt,source,image_url,published_at", { count: "exact" })
      .eq("published", true)
      .in("lang", [lang, "both"])
      // Newsletter stories are dated for the Monday after the Friday email:
      // subscribers can open them by link, the list shows them from then on.
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .order("id")
      .range((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE - 1)
      .then(({ data, count }) => {
        if (cancelled) return;
        setPosts(data || []);
        setTotal(count || 0);
      });

    return () => {
      cancelled = true;
    };
  }, [lang, page]);

  const pages = Math.ceil(total / POSTS_PER_PAGE);
  const pageHref = (n) => (n === 1 ? "#blog" : `#blog/page/${n}`);

  return (
    <section id="blog" className="blog-page">
      <div className="wrap">
        <a href="#top" className="back-link">
          {t.blog.back}
        </a>
        <Reveal className="sec-head">
          <p className="eyebrow">{t.blog.eyebrow}</p>
          <h2>{t.blog.h2}</h2>
          <p className="lede">{t.blog.lede}</p>
        </Reveal>

        {posts === null ? (
          <p className="blog-empty">{t.blog.loading}</p>
        ) : posts.length === 0 ? (
          <p className="blog-empty">{t.blog.empty}</p>
        ) : (
          <>
          <div className="blog-grid">
            {posts.map((p, i) => (
              <Reveal key={p.id} delay={i * 70}>
                {/* Every card opens the post on this site; the original
                    source is linked from there. */}
                <a className="blog-card" href={`#blog/${p.id}`}>
                  <div className={`blog-top${isOwnPost(p) ? " own" : ""}`}>
                    {p.image_url && (
                      <img className="blog-img" src={p.image_url} alt="" loading="lazy" />
                    )}
                    {isOwnPost(p) && (
                      <span className="blog-brand">
                        <img src={marioFace} alt="" />
                        <span>
                          <strong>El Toaster</strong>
                          {t.blog.by}
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="blog-body">
                    <div className="blog-meta">
                      {p.source && <span>{p.source}</span>}
                      <span>{fmtDate(p.published_at, lang)}</span>
                    </div>
                    <h3>{p.title}</h3>
                    {(p.teaser || p.excerpt) && <p>{p.teaser || stripLinks(p.excerpt)}</p>}
                    <span className="blog-more">{t.blog.readMore} →</span>
                  </div>
                </a>
              </Reveal>
            ))}
          </div>

          {pages > 1 && (
            <nav className="blog-pages" aria-label={t.blog.pagesLabel}>
              {page > 1 && (
                <a href={pageHref(page - 1)} rel="prev">
                  ← {t.blog.prev}
                </a>
              )}
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <a
                  key={n}
                  href={pageHref(n)}
                  className="num"
                  aria-current={n === page ? "page" : undefined}
                >
                  {n}
                </a>
              ))}
              {page < pages && (
                <a href={pageHref(page + 1)} rel="next">
                  {t.blog.next} →
                </a>
              )}
            </nav>
          )}
          </>
        )}
      </div>
    </section>
  );
}

/** One post, opened from a blog card or from a newsletter link (#blog/<id>).
 *  Shows the full text here first; the original source is one click further. */
function BlogPost({ t, lang, setLang, id }) {
  const [post, setPost] = useState(undefined); // undefined while loading, null if missing

  useEffect(() => {
    if (!supabase || !/^[0-9a-f-]{36}$/i.test(id)) {
      setPost(null);
      return;
    }
    let cancelled = false;
    supabase
      .from("blog_posts")
      .select("id,kind,lang,send_id,title,excerpt,source,image_url,image_credit,image_credit_url,external_url,source_links,published_at")
      .eq("published", true)
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        setPost(data || null);
        // A link from an email or a share should read in the story's own
        // language, buttons included. Runs once per post, so the visitor can
        // still switch afterwards.
        if (data?.lang === "es" || data?.lang === "en") setLang(data.lang);
      });
    return () => {
      cancelled = true;
    };
  }, [id, setLang]);

  // Switching language on a post opens the same story in the other language:
  // newsletter sections pair by issue and section, news stories by their
  // original link, and Mario's own stories (no link) by sharing the same photo
  // and publish time. With no counterpart the post stays as it is.
  useEffect(() => {
    if (!post || post.lang === lang || !["es", "en"].includes(post.lang)) return;
    let q = supabase.from("blog_posts").select("id").eq("published", true).eq("lang", lang);
    if (post.send_id) q = q.eq("send_id", post.send_id).eq("kind", post.kind);
    else if (post.external_url) q = q.eq("external_url", post.external_url);
    else if (post.image_url) q = q.eq("image_url", post.image_url).eq("published_at", post.published_at);
    else return;
    let cancelled = false;
    q.limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data?.id) location.replace(`#blog/${data.id}`);
      });
    return () => {
      cancelled = true;
    };
  }, [post, lang]);

  return (
    <article className="blog-page blog-post">
      <div className="wrap">
        <a href="#blog" className="back-link">
          {t.blog.backToBlog}
        </a>

        {post === undefined ? (
          <p className="blog-empty">{t.blog.loading}</p>
        ) : post === null ? (
          <p className="blog-empty">{t.blog.notFound}</p>
        ) : (
          <>
            <div className="blog-meta">
              {post.source && <span>{post.source}</span>}
              <span>{fmtDate(post.published_at, lang)}</span>
            </div>
            <h1>{post.title}</h1>

            {isOwnPost(post) && (
              <p className="blog-byline">
                <img src={marioAvatar} alt="" />
                <span>
                  <strong>El Toaster</strong>
                  {t.blog.byline}
                </span>
              </p>
            )}

            {post.image_url && (
              <figure>
                <img src={post.image_url} alt="" />
                {post.image_credit && (
                  <figcaption>
                    {post.image_credit_url ? (
                      <a href={post.image_credit_url} target="_blank" rel="noopener noreferrer">
                        {post.image_credit}
                      </a>
                    ) : (
                      post.image_credit
                    )}
                  </figcaption>
                )}
              </figure>
            )}

            {(post.excerpt || "").split(/\n{2,}/).map((para, i) => (
              <p key={i} className="blog-para">
                {withLinks(para)}
              </p>
            ))}

            {post.external_url && (
              <a
                className="blog-source"
                href={post.external_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t.blog.original(post.source)} →
              </a>
            )}

            {Array.isArray(post.source_links) && post.source_links.length > 0 && (
              <div className="blog-sources">
                <h2>{t.blog.sources}</h2>
                <ul>
                  {post.source_links.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer">
                        {s.label} →
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </article>
  );
}

/**
 * Post text may link a word inline as [text](https://…). The newsletter email
 * understands the same syntax.
 */
const INLINE_LINK = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;

function withLinks(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(INLINE_LINK)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <a key={m.index} href={m[2]} target="_blank" rel="noopener noreferrer">
        {m[1]}
      </a>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Plain text of a post, with [text](url) links reduced to their text. */
const stripLinks = (text) => (text || "").replace(INLINE_LINK, "$1");

/** Full-width band under every blog page that sends readers to the form. */
function BlogCta({ t }) {
  return (
    <section className="midcta">
      <div className="wrap midcta-in">
        <div>
          <h2>{t.blog.ctaTitle}</h2>
          <p className="blog-cta-body">{t.blog.ctaBody}</p>
        </div>
        <a className="btn" href="#empezar">
          {t.blog.ctaButton}
        </a>
      </div>
    </section>
  );
}

/** Soft, non-salesy callout: restaurant operational pain points. Clicking any
 *  one opens Mario's Cal.com booking page in a new tab — framed as "let's
 *  talk," not as a POS pitch. */
function Pains({ t }) {
  return (
    <section id="dolores" className="pains">
      <div className="wrap">
        <div className="pains-top">
          <Reveal className="sec-head pains-head">
            <img
              className="pains-avatar"
              src={marioAvatar}
              alt="Mario Padilla"
              loading="lazy"
            />
            <p className="eyebrow">{t.pains.eyebrow}</p>
            <h2 className="hand pains-h2">{t.pains.h2}</h2>
            <p className="lede">{t.pains.lede}</p>
          </Reveal>

          <Reveal className="pains-photo" delay={90}>
            <img
              src={posTerminal}
              alt={t.pains.imageAlt}
              width="1200"
              height="576"
              loading="lazy"
              decoding="async"
            />
          </Reveal>
        </div>

        <div className="pains-list">
          {t.pains.items.map((p, i) => (
            <Reveal key={i} delay={i * 70}>
              <a className="pain-item" href="/demo">
                {p}
              </a>
            </Reveal>
          ))}
        </div>

        <Reveal delay={t.pains.items.length * 70} className="pos-demo">
          <div>
            <h3>{t.pains.demoTitle}</h3>
            <p>{t.pains.demoText}</p>
          </div>
          <a
            className="btn btn-lg pos-demo-btn"
            href="/demo"
            onClick={() => track("pos_demo_click", { site_language: document.documentElement.lang })}
          >
            {t.pains.demoCta} <span aria-hidden="true">→</span>
          </a>
        </Reveal>

      </div>
    </section>
  );
}

function OneOnOne({ t }) {
  return (
    <section className="one-on-one">
      <div className="wrap">
        <Reveal className="sec-head">
          <p className="eyebrow">{t.oneOnOne.eyebrow}</p>
          <h2>{t.oneOnOne.h2}</h2>
          <p className="lede">{t.oneOnOne.lede}</p>
          <a
            className="btn btn-lg"
            href={CAL_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.oneOnOne.cta}
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function LeadForm({ t, lang }) {
  const [state, setState] = useState("idle"); // idle | sending | done | error
  const [form, setForm] = useState({
    restaurant_name: "",
    contact_name: "",
    email: "",
    phone: "",
    city: "",
    zip_code: "",
    restaurant_type: "",
    street_address: "",
    annual_revenue: "",
    biggest_challenge: "",
    // Not asked for — the language the visitor is reading the site in is the
    // language they'll be contacted in.
    preferred_language: lang,
  });
  const [marketingConsent, setMarketingConsent] = useState(false);
  // What the eligibility endpoint last said about the typed email.
  const [status, setStatus] = useState(null);
  const [cooldown, setCooldown] = useState(null);
  const checkedEmail = useRef("");

  useEffect(() => {
    setForm((f) => ({ ...f, preferred_language: lang }));
  }, [lang]);

  const set = useCallback(
    (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value })),
    []
  );

  const fmtDate = useCallback(
    (iso) =>
      new Date(iso).toLocaleDateString(lang === "en" ? "en-US" : "es-MX", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
    [lang]
  );

  /** Asks the backend whether this email may request a diagnostic and whether
   *  it is already subscribed, so the form can say so before submitting. */
  const checkEmail = useCallback(async (email) => {
    const address = email.trim().toLowerCase();
    if (!supabase || !address || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address)) return null;
    if (checkedEmail.current === address) return status;

    const { data, error } = await supabase.functions.invoke("check-lead-eligibility", {
      body: { email: address },
    });
    if (error) return null;

    checkedEmail.current = address;
    setStatus(data);
    return data;
  }, [status]);

  async function submit(e) {
    e.preventDefault();
    if (state === "sending") return;

    if (!supabase) {
      setState("error");
      return;
    }

    setState("sending");

    const check = await checkEmail(form.email);
    if (check && !check.eligible) {
      setCooldown(check);
      setState("idle");
      return;
    }

    const payload = {
      ...form,
      source: "landing",
      marketing_consent: marketingConsent,
      marketing_consent_at: marketingConsent ? new Date().toISOString() : null,
    };
    const { error } = await supabase.from("leads").insert([payload]);

    if (error) {
      // The 30-day rule is enforced by a database trigger, so a race (or a
      // stale check) still lands here — show the same friendly explanation
      // rather than a generic failure.
      const match = /DIAGNOSTIC_COOLDOWN\s+(\S+)/.exec(error.message || "");
      if (match) {
        const next = new Date(match[1]);
        setCooldown({
          nextEligibleAt: next.toISOString(),
          daysRemaining: Math.max(1, Math.ceil((next.getTime() - Date.now()) / 86400000)),
        });
        setState("idle");
      } else {
        setState("error");
      }
      return;
    }

    setState("done");
    track("generate_lead", {
      form: "diagnostic",
      restaurant_type: payload.restaurant_type,
      newsletter_opt_in: marketingConsent,
      site_language: lang,
    });

    // Best-effort notification + marketing sync — never blocks or fails
    // the UI outcome, since the lead is already safely stored.
    supabase.functions.invoke("send-lead-email", { body: payload }).catch(() => {});
    supabase.functions.invoke("send-diagnostic-email", { body: payload }).catch(() => {});
  }

  return (
    <section className="form-sec" id="empezar">
      <div className="wrap form-grid">
        <Reveal>
          <p className="eyebrow">{t.form.eyebrow}</p>
          <h2 style={{ fontSize: "clamp(2rem, 5vw, 3.2rem)", margin: "14px 0 20px" }}>
            {t.form.h2}
          </h2>
          <p className="lede">{t.form.lede}</p>

          <ul className="checklist">
            {t.form.checklist.map((c, i) => (
              <li key={i}>
                <span className="tick" aria-hidden="true">
                  ✓
                </span>
                <span>{c}</span>
              </li>
            ))}
          </ul>

          <blockquote className="quote">
            <p>“{t.form.quote}”</p>
            <footer>
              <img className="mark" src={marioFace} alt="" />
              {t.form.quoteBy}
            </footer>
          </blockquote>
        </Reveal>

        <Reveal className="form-card" delay={90}>
          {state === "done" ? (
            <div className="done">
              <div className="ic" aria-hidden="true">
                ✓
              </div>
              <h3>{t.form.okTitle}</h3>
              <p>{t.form.okBody}</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate={false}>
              {state === "error" && (
                <div className="alert err" role="alert">
                  {t.form.error}
                </div>
              )}

              <div className="inp">
                <label htmlFor="rest">{t.form.f.restaurant}</label>
                <input
                  id="rest"
                  required
                  autoComplete="organization"
                  value={form.restaurant_name}
                  onChange={set("restaurant_name")}
                />
              </div>

              {/* Required: a brand name alone matches same-named restaurants
                  elsewhere in the metro, which would diagnose the wrong store. */}
              <div className="inp">
                <label htmlFor="addr">{t.form.f.address}</label>
                <input
                  id="addr"
                  required
                  autoComplete="street-address"
                  placeholder={t.form.f.addressPlaceholder}
                  value={form.street_address}
                  onChange={set("street_address")}
                />
                <p className="inp-note">{t.form.f.addressNote}</p>
              </div>

              <div className="row">
                <div className="inp">
                  <label htmlFor="nm">{t.form.f.name}</label>
                  <input
                    id="nm"
                    required
                    autoComplete="name"
                    value={form.contact_name}
                    onChange={set("contact_name")}
                  />
                </div>
                <div className="inp">
                  <label htmlFor="em">{t.form.f.email}</label>
                  <input
                    id="em"
                    type="email"
                    required
                    autoComplete="email"
                    value={form.email}
                    onChange={set("email")}
                    onBlur={(e) => checkEmail(e.target.value)}
                  />
                  {status && !status.eligible && (
                    <p className="inp-note warn">
                      {t.form.cooldownInline(status.daysRemaining)}
                    </p>
                  )}
                </div>
              </div>

              <div className="row">
                <div className="inp">
                  <label htmlFor="ph">{t.form.f.phone}</label>
                  <input
                    id="ph"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={set("phone")}
                  />
                </div>
                <div className="inp">
                  <label htmlFor="ct">{t.form.f.city}</label>
                  <select
                    id="ct"
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={set("city")}
                  >
                    <option value="" disabled>
                      {t.form.f.cityPlaceholderOpt}
                    </option>
                    {t.form.cityOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="row">
                <div className="inp">
                  <label htmlFor="zip">{t.form.f.zip}</label>
                  <input
                    id="zip"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    placeholder={t.form.f.zipPlaceholder}
                    pattern="[0-9]{5}(-[0-9]{4})?"
                    maxLength={10}
                    value={form.zip_code}
                    onChange={set("zip_code")}
                  />
                </div>
                <div className="inp">
                  <label htmlFor="rtype">{t.form.f.restaurantType}</label>
                  <select
                    id="rtype"
                    required
                    value={form.restaurant_type}
                    onChange={set("restaurant_type")}
                  >
                    <option value="" disabled>
                      {t.form.f.restaurantTypePlaceholder}
                    </option>
                    {t.form.restaurantTypeOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="inp">
                <label htmlFor="rev">{t.form.f.revenue}</label>
                <select id="rev" value={form.annual_revenue} onChange={set("annual_revenue")}>
                  <option value="">{t.form.f.revenuePlaceholder}</option>
                  {t.form.f.revenueOptions.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
                <p className="inp-note">{t.form.f.revenueNote}</p>
              </div>

              <div className="inp">
                <label htmlFor="ch">{t.form.f.challenge}</label>
                <div className="chip-row" role="group" aria-label={t.form.f.challenge}>
                  {t.form.challengeOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`chip${form.biggest_challenge === opt ? " active" : ""}`}
                      aria-pressed={form.biggest_challenge === opt}
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          biggest_challenge: f.biggest_challenge === opt ? "" : opt,
                        }))
                      }
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <textarea
                  id="ch"
                  value={form.biggest_challenge}
                  onChange={set("biggest_challenge")}
                />
              </div>

              <div className="inp consent">
                <label htmlFor="lf-consent" className="checkbox-label">
                  <input
                    id="lf-consent"
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                  />
                  <span
                    dangerouslySetInnerHTML={{
                      __html: t.consent.label(t.consent.linkText),
                    }}
                  />
                </label>
                {marketingConsent && status?.subscribed && (
                  <p className="inp-note">{t.form.alreadySubscribed}</p>
                )}
              </div>

              <button className="btn" type="submit" disabled={state === "sending"}>
                {state === "sending" ? t.form.f.sending : t.form.f.submit}
              </button>
              <p className="formnote">{t.form.f.note}</p>
            </form>
          )}
        </Reveal>
      </div>

      {cooldown && (
        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCooldown(null);
          }}
        >
          <div
            className="modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cooldown-title"
          >
            <button
              type="button"
              className="modal-close"
              aria-label={t.form.cooldownClose}
              onClick={() => setCooldown(null)}
            >
              ✕
            </button>
            <div className="done">
              <div className="ic" aria-hidden="true">
                ⏳
              </div>
              <h3 id="cooldown-title">{t.form.cooldownTitle}</h3>
              <p>
                {t.form.cooldownBody(
                  cooldown.daysRemaining,
                  fmtDate(cooldown.nextEligibleAt)
                )}
              </p>
            </div>
            <button type="button" className="btn" onClick={() => setCooldown(null)}>
              {t.form.cooldownClose}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* /about_me: Mario's story, one column, text sections alternating with
   photos, then a short list of credentials and the call to action. */
/* /comunidad: invitation to Mario's free Skool community. */
function CommunityPage({ t, lang }) {
  const c = t.community;
  useEffect(() => {
    const before = document.title;
    document.title = `${c.eyebrow} · ${t.brand.full}`;
    return () => {
      document.title = before;
    };
  }, [c, t]);

  const join = (where) => () => track("community_click", { where, site_language: lang });

  return (
    <section className="community-page">
      <div className="wrap community-hero">
        <Reveal className="community-copy">
          <p className="eyebrow">{c.eyebrow}</p>
          <h1>
            {c.h1a} <span className="hand">{c.h1b}</span>
          </h1>
          <p className="lede">{c.lede}</p>
          <div className="community-meta">
            <img className="community-skool" src={skoolLogo} alt="Skool" width="96" height="31" />
            <span>{c.meta}</span>
          </div>
          <a className="btn btn-lg community-cta" href={SKOOL_URL} target="_blank" rel="noopener noreferrer" onClick={join("hero")}>
            {c.cta} <span aria-hidden="true">→</span>
          </a>
          <p className="community-note">{c.note}</p>
        </Reveal>
        <Reveal className="community-photo" delay={90}>
          <img src={marioCommunity} alt={c.photoAlt} width="900" height="1200" />
        </Reveal>
      </div>

      <div className="wrap">
        <Reveal className="sec-head">
          <h2>{c.topicsH}</h2>
        </Reveal>
        <div className="community-topics">
          {c.topics.map(([icon, h, p], i) => (
            <Reveal key={h} className="community-topic" delay={i * 80}>
              <span className="community-icon" aria-hidden="true">{icon}</span>
              <h3>{h}</h3>
              <p>{p}</p>
            </Reveal>
          ))}
        </div>

        <Reveal className="community-band">
          <div>
            <h2>{c.bandH}</h2>
            <p>{c.bandP}</p>
          </div>
          <a className="btn btn-lg" href={SKOOL_URL} target="_blank" rel="noopener noreferrer" onClick={join("band")}>
            {c.cta} <span aria-hidden="true">→</span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}

const PROGRAM_COUNTRIES = ["US", "MX", "other"];

/** eltoaster.com/programa-ia: waitlist for the 6-month Claude program.
 *  Saved in program_waitlist; a trigger emails Mario. */
function ProgramPage({ t, lang }) {
  const p = t.program;
  const [form, setForm] = useState({ name: "", email: "", phone: "", restaurant: "", address: "", country: "US", member: false });
  const [state, setState] = useState("idle"); // idle | sending | done | error
  const [badPhone, setBadPhone] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    const prev = document.title;
    document.title = `${p.eyebrow} · ${t.brand.full}`;
    return () => {
      document.title = prev;
    };
  }, [p, t]);

  async function submit(e) {
    e.preventDefault();
    if (state === "sending") return;
    const digits = form.phone.replace(/\D/g, "");
    const bad = digits.length < 10 || digits.length > 15;
    setBadPhone(bad);
    if (bad) return;
    if (!supabase) return setState("error");
    setState("sending");
    const { error } = await supabase.from("program_waitlist").insert([
      {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        restaurant_name: form.restaurant.trim(),
        address: form.address.trim(),
        country: form.country,
        skool_member: form.member,
        preferred_language: lang,
      },
    ]);
    if (error) return setState("error");
    track("generate_lead", { form: "ai_program_waitlist", skool_member: form.member, site_language: lang });
    setState("done");
  }

  const toForm = () => track("program_cta_click", { site_language: lang });

  return (
    <section className="program-page">
      <div className="wrap program-hero">
        <Reveal className="program-copy">
          <p className="program-badge">{p.badge}</p>
          <p className="eyebrow">{p.eyebrow}</p>
          <h1>
            {p.h1a} <span className="hand">{p.h1b}</span>
          </h1>
          <p className="lede">{p.lede}</p>
          <ul className="program-facts">
            {p.facts.map(([n, l]) => (
              <li key={l}>
                <b>{n}</b>
                <span>{l}</span>
              </li>
            ))}
          </ul>
          <a className="btn btn-lg program-cta" href="#lista" onClick={toForm}>
            {p.cta} <span aria-hidden="true">→</span>
          </a>
        </Reveal>
        <Reveal className="program-photo" delay={90}>
          <img src={marioCommunity} alt="" width="900" height="1200" />
        </Reveal>
      </div>

      <div className="wrap">
        <Reveal className="sec-head">
          <h2>{p.learnH}</h2>
          <p className="lede">{p.learnP}</p>
        </Reveal>
        <div className="program-grid">
          {p.learn.map(([icon, h, d], i) => (
            <Reveal key={h} className="community-topic" delay={(i % 3) * 80}>
              <span className="community-icon" aria-hidden="true">{icon}</span>
              <h3>{h}</h3>
              <p>{d}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="wrap form-grid program-signup" id="lista">
        <Reveal className="program-for">
          <h2>{p.forH}</h2>
          <ul className="demo-points">
            {p.forList.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <div className="program-skool">
            <img className="community-skool" src={skoolLogo} alt="Skool" width="96" height="31" />
            <h3>{p.skoolH}</h3>
            <p>{p.skoolP}</p>
            <a href={SKOOL_URL} target="_blank" rel="noopener noreferrer" onClick={() => track("community_click", { where: "program", site_language: lang })}>
              {p.skoolCta} <span aria-hidden="true">→</span>
            </a>
          </div>
        </Reveal>

        <Reveal className="form-card demo-card">
          {state === "done" ? (
            <div className="demo-done" role="status">
              <h2>{p.doneTitle}</h2>
              <p>{p.doneText}</p>
              <a className="btn" href={SKOOL_URL} target="_blank" rel="noopener noreferrer">
                {p.doneCta} <span aria-hidden="true">→</span>
              </a>
            </div>
          ) : (
            <form onSubmit={submit}>
              <h2 className="demo-card-title">{p.formTitle}</h2>
              <p className="program-form-p">{p.formP}</p>
              {state === "error" && <div className="alert err" role="alert">{p.error}</div>}
              <div className="inp">
                <label htmlFor="pg-name">{p.name}</label>
                <input id="pg-name" required maxLength={120} autoComplete="name" value={form.name} onChange={set("name")} />
              </div>
              <div className="inp">
                <label htmlFor="pg-email">{p.email}</label>
                <input id="pg-email" type="email" required maxLength={200} autoComplete="email" value={form.email} onChange={set("email")} />
              </div>
              <div className="inp">
                <label htmlFor="pg-phone">{p.phone}</label>
                <input
                  id="pg-phone"
                  type="tel"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={30}
                  placeholder={t.calcPage.phonePlaceholder}
                  aria-invalid={badPhone || undefined}
                  value={form.phone}
                  onChange={set("phone")}
                />
                {badPhone && <p className="inp-note warn">{p.phoneError}</p>}
              </div>
              <div className="inp">
                <label htmlFor="pg-rest">{p.restaurant}</label>
                <input id="pg-rest" required maxLength={160} autoComplete="organization" value={form.restaurant} onChange={set("restaurant")} />
              </div>
              <div className="inp">
                <label htmlFor="pg-addr">{p.address}</label>
                <input id="pg-addr" required maxLength={200} autoComplete="street-address" value={form.address} onChange={set("address")} />
              </div>
              <div className="inp">
                <label htmlFor="pg-country">{p.country}</label>
                <select id="pg-country" required value={form.country} onChange={set("country")}>
                  {PROGRAM_COUNTRIES.map((k) => (
                    <option key={k} value={k}>{p.countryOpts[k]}</option>
                  ))}
                </select>
              </div>
              <label className="program-check">
                <input type="checkbox" checked={form.member} onChange={(e) => setForm((f) => ({ ...f, member: e.target.checked }))} />
                <span>{p.member}</span>
              </label>
              <button className="btn btn-lg demo-submit" type="submit" disabled={state === "sending"}>
                {state === "sending" ? p.sending : p.submit}
              </button>
              <p className="formnote">
                {p.note} <a href="/#privacy">{t.calcPage.privacy}</a>
              </p>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}

function AboutPage({ t }) {
  const a = t.about;
  useEffect(() => {
    const before = document.title;
    document.title = a.title;
    return () => {
      document.title = before;
    };
  }, [a.title]);

  return (
    <section className="about-page">
      <div className="wrap about-wrap">
        <header className="about-hero">
          <img className="about-avatar" src={marioAvatar} alt="" />
          <p className="eyebrow">{a.eyebrow}</p>
          <h1>
            {a.h1a} <span className="hand">{a.h1b}</span>
          </h1>
          <p className="lede">{a.sub}</p>
        </header>

        {a.sections.map((s) => (
          <div key={s.h}>
            <Reveal className="about-sec">
              <h2>{s.h}</h2>
              {s.p.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </Reveal>
            {s.img && (
              <Reveal as="figure" className="about-photo">
                <img src={s.img} alt={s.alt} loading="lazy" />
              </Reveal>
            )}
          </div>
        ))}

        <Reveal className="about-creds">
          <h2>{a.credsH}</h2>
          <div className="about-creds-grid">
            {a.creds.map(([h, items]) => (
              <div key={h}>
                <h3>{h}</h3>
                <ul>
                  {items.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal className="about-cta">
          <h2>{a.ctaH}</h2>
          <p className="lede">{a.ctaP}</p>
          <div className="about-cta-btns">
            <a className="btn" href={CAL_URL} target="_blank" rel="noopener noreferrer">
              {a.cta}
            </a>
            <a className="btn ghost" href="/#empezar">
              {a.cta2}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const RANK_UNLOCK_KEY = "rankingUnlocked";

function downloadFile(href) {
  const a = document.createElement("a");
  a.href = href;
  a.download = href.split("/").pop();
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Name, email and the newsletter opt-in before a ranking's PDF downloads.
 *  Remembered in this browser, so later PDFs download straight away. */
/** One sign-up for both the criteria and the PDF: whoever leaves their
 *  details for one is never asked again for the other in this browser. */
function RankingGate({ r, lang, city, category, purpose, onUnlock }) {
  const [form, setForm] = useState({ name: "", email: "" });
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState("idle"); // idle | sending | error
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (state === "sending" || !consent) return;
    if (!supabase) {
      setState("error");
      return;
    }
    setState("sending");
    const email = form.email.trim();
    const { error } = await supabase.from("ranking_leads").insert([
      { name: form.name.trim(), email, city, preferred_language: lang, category, purpose },
    ]);
    if (error) {
      setState("error");
      return;
    }
    // They opted in, so they join the newsletter (an existing subscriber just
    // gets "already" back). The download doesn't wait on it.
    supabase.functions.invoke("newsletter-subscribe", { body: { email, lang, source: "ranking" } }).catch(() => {});
    try {
      localStorage.setItem(RANK_UNLOCK_KEY, "1");
    } catch {
      /* storage unavailable — they still get this download */
    }
    track("generate_lead", { form: "ranking", ranking: category, purpose, city, site_language: lang });
    onUnlock();
  }

  return (
    <div className="form-card rank-gate">
      <h3>{r.gateFor[purpose].title}</h3>
      <p className="rank-gate-lede">{r.gateFor[purpose].lede}</p>
      <p className="rank-gate-both">{r.gateBoth}</p>
      <form onSubmit={submit}>
        {state === "error" && (
          <div className="alert err" role="alert">
            {r.gateError}
          </div>
        )}
        <div className="inp">
          <label htmlFor="rg-name">{r.name}</label>
          <input id="rg-name" required maxLength={120} autoComplete="name" value={form.name} onChange={set("name")} />
        </div>
        <div className="inp">
          <label htmlFor="rg-email">{r.email}</label>
          <input
            id="rg-email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
          />
        </div>
        <div className="inp consent">
          <label htmlFor="rg-consent" className="checkbox-label">
            <input
              id="rg-consent"
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              {r.consent}{" "}
              <a href="/#privacy" target="_blank" rel="noopener noreferrer">
                {r.privacy}
              </a>
              .
            </span>
          </label>
        </div>
        <button className="btn" type="submit" disabled={state === "sending" || !consent}>
          {state === "sending" ? r.unlocking : r.gateFor[purpose].btn}
        </button>
        <p className="formnote">{r.gateNote}</p>
      </form>
    </div>
  );
}

function RankingsPage({ t, lang }) {
  const r = t.rankings;
  const [city, setCity] = useState("phoenix");
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return localStorage.getItem(RANK_UNLOCK_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const before = document.title;
    document.title = r.title;
    return () => {
      document.title = before;
    };
  }, [r.title]);

  const [catId, setCatId] = useState(null);
  const cats = RANKINGS[city];
  const cat = cats ? cats.find((c) => c.id === catId) || cats[0] : null;
  const items = cat ? cat.items : null;
  // A ranking can go live before its PDF exists (pdf: false); then the button hides.
  const pdf = cat && cat.pdf !== false ? `/rankings/top-${items.length}-${cat.id}-${city}-2026.pdf` : null;

  const row = (it, n) => {
    const meta = [it.dish, it.city && (/sucursales/i.test(it.city) ? it.city : `${it.city}, AZ`)]
      .filter(Boolean)
      .join(" · ");
    return (
      <li key={n} className={"rank-item" + (n <= 3 ? " top" : "")}>
        <span className="rank-num">{n}</span>
        <div className="rank-body">
          <strong className="rank-name">{it.name}</strong>
          {meta && <span className="rank-meta">{meta}</span>}
        </div>
      </li>
    );
  };
  const [gateOpen, setGateOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [critOpen, setCritOpen] = useState(false);
  const closeCrit = useCallback(() => setCritOpen(false), []);
  useEffect(() => setDone(false), [catId, city]);

  // One sign-up opens both the criteria and the PDF. Someone who already left
  // their details goes straight through; everyone else sees the form first.
  const openCriteria = () => (unlocked ? setCritOpen(true) : setGateOpen("criteria"));
  const getPdf = () => {
    if (!unlocked) return setGateOpen("pdf");
    downloadFile(pdf);
    setDone(true);
  };
  const unlockedFor = (purpose) => {
    setUnlocked(true);
    setGateOpen(false);
    if (purpose === "criteria") {
      setCritOpen(true);
    } else {
      setDone(true);
      downloadFile(pdf);
    }
  };
  useEffect(() => {
    if (!gateOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setGateOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gateOpen]);

  return (
    <section className="rank-page">
      <div className="wrap rank-wrap">
        <header className="rank-hero">
          <p className="eyebrow">{r.eyebrow}</p>
          <h1>
            {r.h1a} <span className="hand">{r.h1b}</span> {r.h1c}
          </h1>
          <p className="lede">{r.sub}</p>
          <p className="rank-share">
            {r.share} <strong>eltoaster.com/ranking</strong>
          </p>
        </header>

        <h2 className="rank-cities-h">{r.citiesH}</h2>
        <div className="rank-cities" role="tablist" aria-label={r.citiesH}>
          {CITIES.map((c) => {
            const live = Boolean(RANKINGS[c.id]);
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={city === c.id}
                className={"rank-city" + (live ? "" : " soon")}
                onClick={() => setCity(c.id)}
              >
                <span className="rank-city-name">{c.name}</span>
                <span className="rank-city-sub">{live ? c.state : r.soon}</span>
              </button>
            );
          })}
        </div>

        {items ? (
          <div className="rank-list-box">
            <label className="rank-cities-h rank-select-label" htmlFor="rank-cat">
              {r.catsH}
            </label>
            <div className="rank-select">
              <select id="rank-cat" value={cat.id} onChange={(e) => setCatId(e.target.value)}>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {r.listH.replace("{n}", c.items.length)} {c.label[lang]}
                  </option>
                ))}
              </select>
            </div>

            <h2 className="rank-list-h">
              {r.listH.replace("{n}", items.length)} <span className="hand">{cat.label[lang]}</span>{" "}
              {r.listIn} {CITIES.find((c) => c.id === city).name}
            </h2>

            {/* For owners: how the order was decided, one tap away. */}
            <div className="rank-crit-banner">
              <span className="rank-crit-art" aria-hidden="true">
                <i style={{ height: "100%" }} />
                <i style={{ height: "64%" }} />
                <i style={{ height: "30%" }} />
              </span>
              <div className="rank-crit-text">
                <p className="rank-crit-eyebrow">{r.critBannerEyebrow}</p>
                <strong>{r.critBannerH}</strong>
                <span>{r.critBannerP}</span>
              </div>
              <button type="button" className="btn rank-crit-btn" onClick={openCriteria}>
                {r.critBannerBtn}
              </button>
            </div>

            {/* The whole list, the same as the Instagram post. */}
            <ol className="rank-list rank-full" style={{ "--rows": Math.ceil(items.length / 2) }}>
              {items.map((it, i) => row(it, i + 1))}
            </ol>

            <button type="button" className="rank-crit-link" onClick={openCriteria}>
              {r.critLink}
            </button>

            {pdf && (
              <div className="rank-pdf-box" id="rank-gate">
                <button type="button" className="btn ghost rank-pdf" onClick={getPdf}>
                  {r.pdf}
                </button>
                {done && (
                  <p className="rank-done">
                    {r.done}{" "}
                    <a href={pdf} download>
                      {r.again}
                    </a>
                  </p>
                )}
              </div>
            )}

            {gateOpen && (
              <div className="crit-overlay" onClick={() => setGateOpen(false)}>
                <div
                  className="crit-panel rank-gate-panel"
                  role="dialog"
                  aria-modal="true"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button type="button" className="crit-x" onClick={() => setGateOpen(false)} aria-label={r.crit.close}>
                    ×
                  </button>
                  <RankingGate
                    r={r}
                    lang={lang}
                    city={city}
                    category={cat.id}
                    purpose={gateOpen}
                    onUnlock={() => unlockedFor(gateOpen)}
                  />
                </div>
              </div>
            )}

            {critOpen && (
              <Suspense fallback={null}>
                <RankingCriteria
                  c={r.crit}
                  ranking={cat.id}
                  items={items}
                  label={cat.label[lang]}
                  method={cat.method}
                  onClose={closeCrit}
                />
              </Suspense>
            )}
          </div>
        ) : (
          <div className="rank-soon">
            <h2>{r.soonH}</h2>
            <p>{r.soonP}</p>
            <button type="button" className="btn ghost" onClick={() => setCity("phoenix")}>
              {r.soonBtn}
            </button>
          </div>
        )}

        <div className="about-cta rank-owner">
          <p className="rank-owner-eyebrow">{r.ownerEyebrow}</p>
          <h2>{r.ownerH}</h2>
          <p className="lede">{r.ownerP}</p>
          <ul className="rank-owner-points">
            {r.ownerPoints.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <a className="btn" href="/#empezar">
            {r.ownerBtn}&nbsp;→
          </a>
        </div>
      </div>
    </section>
  );
}

function PrivacyPolicy({ t }) {
  return (
    <section className="privacy-page">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <a href="#top" className="back-link">
          {t.privacy.back}
        </a>
        <h1>{t.privacy.title}</h1>
        <p className="updated">{t.privacy.updated}</p>
        <p className="lede">{t.privacy.intro}</p>

        {[...t.privacy.sections, ...(analyticsEnabled ? [t.privacy.analytics] : [])].map((s, i) => (
          <div key={i} className="privacy-sec">
            <h2>{s.h}</h2>
            <p>{s.p}</p>
          </div>
        ))}

        <p className="disclaimer">{t.privacy.disclaimer}</p>
      </div>
    </section>
  );
}

/** POSTs to an Edge Function and returns its JSON whatever the HTTP status —
 *  these pages need the body of a 404/409 to say what went wrong. */
async function callFunction(name, body) {
  const base = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  try {
    const res = await fetch(`${base}/functions/v1/${name}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(body),
    });
    return { status: res.status, data: await res.json().catch(() => null) };
  } catch {
    return { status: 0, data: null };
  }
}

/** Landing page for every unsubscribe link (#unsubscribe/t/<token> from the
 *  newsletter, #unsubscribe/l/<lead id> from diagnostic emails). Opting out
 *  takes a click here, so a mail scanner opening the link can't do it. */
function Unsubscribe({ t }) {
  const [, kind, value] = window.location.hash.split("/");
  const [state, setState] = useState(value ? "confirm" : "missing"); // confirm | working | done | missing | error

  async function confirm() {
    setState("working");
    const { status, data } = await callFunction("unsubscribe", { [kind === "t" ? "t" : "l"]: value });
    setState(data?.ok ? "done" : status === 404 ? "missing" : "error");
  }

  const u = t.unsubscribe;
  return (
    <section className="privacy-page">
      <div className="wrap notice">
        {state === "done" ? (
          <>
            <h1>{u.doneTitle}</h1>
            <p className="lede">{u.doneBody}</p>
          </>
        ) : state === "missing" ? (
          <>
            <h1>{u.missingTitle}</h1>
            <p className="lede">{u.missingBody}</p>
          </>
        ) : (
          <>
            <h1>{u.title}</h1>
            <p className="lede">{u.body}</p>
            <button type="button" className="btn" onClick={confirm} disabled={state === "working"}>
              {state === "working" ? u.working : u.button}
            </button>
            {state === "error" && (
              <p className="notice-msg" role="alert">
                {u.error}
              </p>
            )}
          </>
        )}
        <a href="#top" className="back-link">
          {u.back}
        </a>
      </div>
    </section>
  );
}

/** Mario's approval page, opened from the test email (#send/<id>/<token>).
 *  Shows what the issue contains and who it reaches before anything goes out. */
function NewsletterSend({ t, lang }) {
  const [, send, token] = window.location.hash.split("/");
  const [issue, setIssue] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | sending | missing
  const [problem, setProblem] = useState(null);

  useEffect(() => {
    let alive = true;
    callFunction("newsletter-send", { send, token, action: "status" }).then(({ data }) => {
      if (!alive) return;
      if (!data?.id) return setState("missing");
      setIssue(data);
      setState("ready");
    });
    return () => {
      alive = false;
    };
  }, [send, token]);

  async function approve() {
    setState("sending");
    setProblem(null);
    const { data } = await callFunction("newsletter-send", { send, token, action: "live" });
    if (data?.id) setIssue(data);
    if (!data?.id || data.error) setProblem(data?.error || "error");
    setState("ready");
  }

  const s = t.sendPage;
  // Issues are timed in Arizona, whatever the reader's clock says.
  const day = (iso, withTime) =>
    new Date(iso).toLocaleString(lang === "en" ? "en-US" : "es-MX", {
      timeZone: "America/Phoenix",
      weekday: "long",
      month: "long",
      day: "numeric",
      ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    });
  if (state === "loading" || state === "missing") {
    return (
      <section className="privacy-page">
        <div className="wrap notice">
          <h1>{s.title}</h1>
          <p className="lede">{state === "loading" ? s.loading : s.notFound}</p>
        </div>
      </section>
    );
  }

  const blocked =
    problem ||
    (issue.status === "draft" || issue.status === "cancelled" ? issue.status : null) ||
    (!issue.mailing_address_set && issue.status !== "sent" ? "mailing_address_missing" : null);
  const canSend = ["test_sent", "failed"].includes(issue.status) && issue.mailing_address_set;
  const later = issue.send_at && new Date(issue.send_at) > new Date() ? day(issue.send_at, true) : null;
  const onBlog = issue.blog_publish_at ? day(issue.blog_publish_at, false) : null;

  return (
    <section className="privacy-page">
      <div className="wrap notice">
        <h1>{s.title}</h1>

        {issue.status === "sent" ? (
          <p className="lede">{s.sent(issue.recipients ?? 0)}</p>
        ) : issue.status === "scheduled" ? (
          <p className="lede">{s.scheduled(issue.live_recipients, day(issue.send_at, true), onBlog)}</p>
        ) : (
          <p className="lede">
            {s.audience(issue.live_recipients)}
            {later && ` ${s.when(later, onBlog)}`}
          </p>
        )}

        <h2>{s.stories}</h2>
        <ol className="notice-list">
          {(issue.stories?.[lang] || []).map((title) => (
            <li key={title}>{title}</li>
          ))}
        </ol>

        {issue.status !== "sent" && issue.status !== "scheduled" && (
          <button
            type="button"
            className="btn"
            onClick={approve}
            disabled={!canSend || state === "sending"}
          >
            {state === "sending"
              ? s.sending
              : later
                ? s.approve(issue.live_recipients)
                : s.button(issue.live_recipients)}
          </button>
        )}

        {issue.status !== "sent" && blocked && (
          <p className="notice-msg" role="alert">
            {s.status[blocked] || s.status.error}
          </p>
        )}
        {issue.last_error && <p className="notice-msg">{issue.last_error}</p>}
      </div>
    </section>
  );
}

function Newsletter({ t, lang }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | ok | already | invalid | error

  async function submit(e) {
    e.preventDefault();
    if (state === "sending") return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setState("invalid");
      return;
    }
    if (!supabase) {
      setState("error");
      return;
    }

    setState("sending");
    const { data, error } = await supabase.functions.invoke("newsletter-subscribe", {
      body: { email: email.trim(), lang },
    });

    if (error || !data) {
      setState("error");
      return;
    }
    setState(data.status === "already" ? "already" : data.status === "subscribed" ? "ok" : "error");
    if (data.status === "subscribed") {
      track("sign_up", { method: "newsletter", site_language: lang });
      setEmail("");
    }
  }

  return (
    <div className="newsletter" id="newsletter">
      <h3>{t.newsletter.h}</h3>
      <p className="newsletter-lede">{t.newsletter.lede}</p>
      <form className="newsletter-form" onSubmit={submit}>
        <input
          type="email"
          aria-label={t.newsletter.h}
          placeholder={t.newsletter.placeholder}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state !== "sending") setState("idle");
          }}
        />
        <button className="btn dark outline-white" type="submit" disabled={state === "sending"}>
          {state === "sending" ? t.newsletter.sending : t.newsletter.cta}
        </button>
      </form>
      {state !== "idle" && state !== "sending" && (
        <p className={`newsletter-msg${state === "ok" ? " ok" : ""}`} role="status">
          {t.newsletter[state === "ok" ? "ok" : state]}
        </p>
      )}
    </div>
  );
}

function Footer({ t, lang }) {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-top">
          <h3>{t.foot.h}</h3>
          <Newsletter t={t} lang={lang} />
        </div>

        <div className="foot-brand">
          <img className="mark" src={marioFace} alt="" />
          <div>
            <p className="logo-text">
              El&nbsp;Toaster
              <small>{t.brand.by}</small>
            </p>
            <p className="foot-brand-line">{t.brand.foot}</p>
            <div className="foot-social">
              {SOCIALS.map(([name, href, d]) => (
                <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} title={name}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="foot-links" style={{ marginTop: 28 }}>
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <a href={homeHref("#privacy")}>{t.privacy.title}</a>
        </div>

        <div className="foot-bot">
          <span>
            © {new Date().getFullYear()} Desde Zero · Mario Padilla · {t.foot.rights}
          </span>
          <span style={{ maxWidth: "62ch" }}>{t.foot.disclaimer}</span>
        </div>
      </div>
    </footer>
  );
}

/* ---------------- app ---------------- */

export default function App() {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem("lang");
      if (saved === "es" || saved === "en") return saved;
    } catch {
      /* storage unavailable — fall through */
    }
    return navigator.language?.toLowerCase().startsWith("en") ? "en" : "es";
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("lang", lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  // Language changes are an event; the language itself rides along on every hit.
  const lastLang = useRef(lang);
  useEffect(() => {
    setLanguage(lang);
    if (lastLang.current === lang) return;
    lastLang.current = lang;
    track("language_change", { language: lang });
  }, [lang]);

  const t = content[lang];

  const routeFromHash = () => {
    const h = window.location.hash;
    if (h === "#privacy") return "privacy";
    if (h === "#blog" || h.startsWith("#blog/")) return "blog";
    if (h.startsWith("#unsubscribe")) return "unsubscribe";
    if (h.startsWith("#send/")) return "send";
    return "site";
  };

  const [route, setRoute] = useState(routeFromHash);
  // The token pages carry their identifier in the hash, so they are keyed by
  // it: a different link in the same tab must start from a clean page.
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === "#calculadora") {
        window.location.replace("/calculator");
        return;
      }
      setRoute(routeFromHash());
      setHash(window.location.hash);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Analytics: one page_view per real page (anchors inside the landing page
  // don't count). Inert until a Measurement ID is set; see src/analytics.js.
  useEffect(() => {
    startAnalytics();
    trackPage(lang);
  }, [hash]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pages start at the top. Going back to the landing page with an anchor
  // (#empezar from a blog post) needs a nudge, because the target did not
  // exist yet when the browser handled the hash change.
  // Anchors within the landing page are left to the browser's own smooth
  // scroll; this only steps in when arriving from another page.
  const prevRoute = useRef(null);
  useEffect(() => {
    const arriving = prevRoute.current !== "site";
    prevRoute.current = route;
    if (route !== "site") {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    if (!arriving) return;
    const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView({ behavior: "instant" });
  }, [hash, route]);

  // Private owner panel. Access is checked by the database (see Admin.jsx),
  // so this route only decides what to render.
  if (window.location.pathname.replace(/\/+$/, "") === "/admin") {
    return (
      <Suspense fallback={null}>
        <AdminPage />
      </Suspense>
    );
  }

  // A real path rather than a #route, so the address people share reads
  // eltoaster.com/calculator. vercel.json rewrites it to index.html.
  if (window.location.pathname.replace(/\/+$/, "") === "/calculator") {
    return (
      <>
        <Nav lang={lang} setLang={setLang} t={t} />
        <main>
          <CalculatorPage t={t} lang={lang} />
        </main>
        <Footer t={t} lang={lang} />
        <MobileBar t={t} />
      </>
    );
  }

  if (window.location.pathname.replace(/\/+$/, "") === "/demo") {
    return (
      <>
        <Nav lang={lang} setLang={setLang} t={t} />
        <main>
          <DemoPage t={t} lang={lang} />
        </main>
        <Footer t={t} lang={lang} />
        <MobileBar t={t} />
      </>
    );
  }

  // eltoaster.com/ranking is the short one to say out loud in videos.
  if (["/rankings", "/ranking"].includes(window.location.pathname.replace(/\/+$/, ""))) {
    return (
      <>
        <Nav lang={lang} setLang={setLang} t={t} />
        <main>
          <RankingsPage t={t} lang={lang} />
        </main>
        <Footer t={t} lang={lang} />
        <MobileBar t={t} />
      </>
    );
  }

  if (["/comunidad", "/community"].includes(window.location.pathname.replace(/\/+$/, ""))) {
    return (
      <>
        <Nav lang={lang} setLang={setLang} t={t} />
        <main>
          <CommunityPage t={t} lang={lang} />
        </main>
        <Footer t={t} lang={lang} />
        <MobileBar t={t} />
      </>
    );
  }

  if (["/programa-ia", "/ai-program"].includes(window.location.pathname.replace(/\/+$/, ""))) {
    return (
      <>
        <Nav lang={lang} setLang={setLang} t={t} />
        <main>
          <ProgramPage t={t} lang={lang} />
        </main>
        <Footer t={t} lang={lang} />
        <MobileBar t={t} />
      </>
    );
  }

  if (window.location.pathname.replace(/\/+$/, "") === "/about_me") {
    return (
      <>
        <Nav lang={lang} setLang={setLang} t={t} />
        <main>
          <AboutPage t={t} />
        </main>
        <Footer t={t} lang={lang} />
        <MobileBar t={t} />
      </>
    );
  }

  if (route === "privacy") {
    return (
      <>
        <Nav lang={lang} setLang={setLang} t={t} />
        <main>
          <PrivacyPolicy t={t} />
        </main>
        <Footer t={t} lang={lang} />
      </>
    );
  }

  if (route === "unsubscribe" || route === "send") {
    return (
      <>
        <Nav lang={lang} setLang={setLang} t={t} />
        <main>
          {route === "send" ? (
            <NewsletterSend key={hash} t={t} lang={lang} />
          ) : (
            <Unsubscribe key={hash} t={t} />
          )}
        </main>
      </>
    );
  }

  if (route === "blog") {
    // #blog is page 1, #blog/page/<n> the rest; anything else is one post.
    const pageMatch = hash.match(/^#blog\/page\/(\d+)$/);
    const blogPage = pageMatch ? Math.max(1, Number(pageMatch[1])) : hash === "#blog" ? 1 : 0;
    return (
      <>
        <Nav lang={lang} setLang={setLang} t={t} />
        <main>
          {blogPage ? (
            <Blog t={t} lang={lang} page={blogPage} />
          ) : (
            <BlogPost key={hash} t={t} lang={lang} setLang={setLang} id={hash.slice(6)} />
          )}
          <BlogCta t={t} />
        </main>
        <Footer t={t} lang={lang} />
        <MobileBar t={t} />
      </>
    );
  }

  return (
    <>
      <Nav lang={lang} setLang={setLang} t={t} />
      <main>
        <Hero t={t} />
        <Stats t={t} />
        <Clients t={t} />
        <VideoIntro t={t} />
        <Problem t={t} />
        <MidCta t={t} />
        <Diagnostic t={t} />
        <Steps t={t} />
        <Pains t={t} />
        <LeadForm t={t} lang={lang} />
        <OneOnOne t={t} />
      </main>
      <Footer t={t} lang={lang} />

      <MobileBar t={t} />
    </>
  );
}
