"use client";

import Image from "next/image";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { RevealWords } from "@/components/ui/reveal";
import { useCopy, useLang } from "@/lib/i18n";
import { useIsMobile } from "@/lib/use-mobile";

/*
 * Also a Future Pilot · "The Takeoff Roll". The section opens on a single
 * hairline horizon with the headline split across it. Scrolling parts the two
 * lines like a canopy and the photo opens between them, whole and uncropped
 * (16:9, exactly as it was shot). An ember head-up display flies a takeoff
 * over it, 80 knots, V1, rotate, positive climb, and then clears away so the
 * last frame is just the picture. Below it, the story.
 */

const PHOTO = { src: "/images/cockpit.webp", w: 1600, h: 900 };
const EMBER = "#FF4D1F";

const COPY = {
  en: {
    eyebrow: "Off the clock",
    l1: "Also a",
    l2: "future pilot.",
    rec: "Archive · Flight deck",
    reg: "Reg SU-AAB",
    alt: "Amr as a child, smiling from the first officer's seat on an Airbus flight deck.",
    since: ["Pilot since", "childhood."],
    p1: "That's me in the first officer's seat of an Airbus, years before I wrote my first line of code, grinning like the tower had just cleared me for takeoff. The photo is old. The plan isn't.",
    p2: "Flying and building ask for the same things: a checklist you respect, instruments you trust, and a steady hand when the numbers start moving. I bring that flight-deck discipline to every project, and I'm still aiming for the left seat.",
    specs: [
      ["Seat", "First officer's, the right"],
      ["Aircraft", "Airbus · SU-AAB"],
      ["Next", "The left seat"],
    ],
    cleared: "Cleared for takeoff.",
  },
  ar: {
    eyebrow: "خارج أوقات العمل",
    l1: "وأيضًا،",
    l2: "طيّار المستقبل.",
    rec: "أرشيف · قمرة القيادة",
    reg: "Reg SU-AAB",
    alt: "عمرو طفلًا يبتسم من مقعد مساعد الطيّار في قمرة قيادة طائرة إيرباص.",
    since: ["طيّار منذ", "الطفولة."],
    p1: "هذا أنا في مقعد مساعد الطيّار على متن طائرة إيرباص، قبل أن أكتب أول سطر من الكود بسنوات، أبتسم وكأن برج المراقبة منحني للتوّ إذن الإقلاع. الصورة قديمة، أما الحلم فلا.",
    p2: "الطيران والبرمجة يطلبان الأشياء نفسها: قائمة تحقّق تُحترم، وأجهزة يُوثق بها، ويدًا ثابتة حين تبدأ الأرقام بالتحرّك. أحمل انضباط قمرة القيادة إلى كل مشروع، وما زال هدفي المقعد الأيسر.",
    specs: [
      ["المقعد", "مساعد الطيّار، الأيمن"],
      ["الطائرة", "إيرباص · SU-AAB"],
      ["التالي", "المقعد الأيسر"],
    ],
    cleared: "مأذون بالإقلاع.",
  },
};

/* the takeoff, as a function of how far the roll has gone (0..1) */
function flight(t: number) {
  const kt = Math.round(t * 168);
  const rot = Math.max(0, (t - 0.84) / 0.16); // rotation starts just past V1/VR
  const pitch = Math.min(1, rot) * 12.5;
  const alt = Math.round(rot * rot * 420);
  const call = t >= 0.97 ? "POSITIVE CLIMB" : kt >= 150 ? "ROTATE" : kt >= 140 ? "V1" : kt >= 100 ? "100 KNOTS" : kt >= 80 ? "80 KNOTS" : t > 0.02 ? "TOGA · SRS" : "";
  return { kt, pitch, alt, call };
}

/* ── the head-up display, drawn in the photo's own coordinates ─────────── */
function Hud({ ladder, call }: { ladder: React.RefObject<SVGGElement | null>; call: string }) {
  const PX = 18; // px per degree of pitch, in 1600×900 units
  const rungs = [-10, -5, 5, 10, 15, 20];
  return (
    <svg viewBox={`0 0 ${PHOTO.w} ${PHOTO.h}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <clipPath id="pilot-hud-window">
          <rect x="520" y="150" width="560" height="560" rx="8" />
        </clipPath>
      </defs>
      <g
        fill="none"
        stroke={EMBER}
        strokeWidth="2.6"
        strokeLinecap="round"
        style={{ filter: "drop-shadow(0 0 2px rgba(0,0,0,0.85)) drop-shadow(0 0 10px rgba(255,77,31,0.55))" }}
      >
        {/* the pitch ladder: moves with the nose, inside its window */}
        <g clipPath="url(#pilot-hud-window)">
          <g ref={ladder}>
            {/* horizon */}
            <line x1="300" y1="450" x2="740" y2="450" />
            <line x1="860" y1="450" x2="1300" y2="450" />
            {rungs.map((d) => {
              const y = 450 - d * PX;
              const dash = d < 0 ? "10 9" : undefined;
              return (
                <g key={d}>
                  <path d={`M630 ${y + (d > 0 ? 12 : -12)} V${y} H730`} strokeDasharray={dash} />
                  <path d={`M970 ${y + (d > 0 ? 12 : -12)} V${y} H870`} strokeDasharray={dash} />
                  <text x="610" y={y + 7} fill={EMBER} stroke="none" fontSize="20" textAnchor="end" fontFamily="var(--font-mono), monospace">
                    {Math.abs(d)}
                  </text>
                  <text x="990" y={y + 7} fill={EMBER} stroke="none" fontSize="20" fontFamily="var(--font-mono), monospace">
                    {Math.abs(d)}
                  </text>
                </g>
              );
            })}
          </g>
        </g>

        {/* the flight path marker */}
        <circle cx="800" cy="450" r="16" />
        <path d="M760 450 H784 M816 450 H840 M800 434 V418" />

        {/* bank scale, top */}
        <path d="M640 210 A 220 220 0 0 1 960 210" strokeOpacity="0.7" />
        {[-30, -20, -10, 0, 10, 20, 30].map((a) => (
          <line key={a} x1="800" y1="196" x2="800" y2={a === 0 ? 172 : 184} transform={`rotate(${a} 800 420)`} />
        ))}
      </g>

      {/* the callout: what the pilot flying would hear */}
      {call ? (
        <text
          key={call}
          x="800"
          y="770"
          textAnchor="middle"
          fill={EMBER}
          fontSize="34"
          letterSpacing="6"
          fontFamily="var(--font-mono), monospace"
          style={{ paintOrder: "stroke", stroke: "rgba(0,0,0,0.75)", strokeWidth: 6, animation: "pilot-call 0.45s ease-out" }}
        >
          {call}
        </text>
      ) : null}
    </svg>
  );
}

export function Pilot() {
  const c = useCopy(COPY);
  const { lang } = useLang();
  const ar = lang === "ar";
  const reduce = !!useReducedMotion();
  const mobile = useIsMobile();

  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const ladder = useRef<SVGGElement>(null);
  const spd = useRef<HTMLSpanElement>(null);
  const alt = useRef<HTMLSpanElement>(null);
  const pit = useRef<HTMLSpanElement>(null);
  const [half, setHalf] = useState(240);
  const [call, setCall] = useState("");

  // half the photo's height, so the two headline lines part exactly around it
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHalf(el.offsetHeight / 2));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { scrollYProgress: p } = useScroll({ target: track, offset: ["start start", "end end"] });

  // act I: the canopy opens
  const open = useTransform(p, [0.04, 0.34], [50, 0], { clamp: true });
  const clip = useTransform(open, (o) => `inset(${o}% 0% ${o}% 0% round ${mobile ? 10 : 18}px)`);
  const scale = useTransform(p, [0.04, 0.4], [0.86, 1], { clamp: true });
  const lift = useTransform(p, [0.04, 0.34], [0, 1], { clamp: true });
  const y1 = useTransform(lift, (v) => -v * (half + (mobile ? 46 : 80)));
  const y2 = useTransform(lift, (v) => v * (half + (mobile ? 78 : 80)));
  const headO = useTransform(p, mobile ? [0.8, 0.95] : [0.22, 0.36], [1, mobile ? 1 : 0]);
  const horizonO = useTransform(p, [0.02, 0.12], [1, 0]);
  const glow = useTransform(p, [0.1, 0.5, 1], [0.15, 0.75, 0.45]);

  // act II: the takeoff roll, then the HUD clears and the picture stands alone
  const roll = useTransform(p, [0.36, 0.8], [0, 1], { clamp: true });
  const hudO = useTransform(p, [0.3, 0.4, 0.84, 0.94], [0, 1, 1, 0]);
  const readO = useTransform(p, [0.3, 0.4, 0.84, 0.94], [0, 1, 1, 0.35]);
  const shake = useTransform(roll, (t) => (reduce || t <= 0 || t >= 0.86 ? 0 : Math.sin(t * 260) * 0.9 * (1 - t)));

  useMotionValueEvent(roll, "change", (t) => {
    const f = flight(t);
    ladder.current?.setAttribute("transform", `rotate(${(Math.sin(t * 9) * 1.4).toFixed(2)} 800 450) translate(0 ${(f.pitch * 18).toFixed(1)})`);
    if (spd.current) spd.current.textContent = String(f.kt).padStart(3, "0");
    if (alt.current) alt.current.textContent = String(f.alt).padStart(4, "0");
    if (pit.current) pit.current.textContent = `+${f.pitch.toFixed(1)}`;
    setCall((cur) => (cur === f.call ? cur : f.call));
  });

  // Arabic's accent line is set in Amiri at 1.12em (globals.css), so size the
  // whole heading and let both lines follow it
  const display: React.CSSProperties = { fontSize: ar ? (mobile ? "11vw" : "clamp(2.6rem, 8.5vw, 8.5rem)") : mobile ? "13vw" : "clamp(3rem, 10.5vw, 11.5rem)" };

  const photo = (
    <Image
      src={PHOTO.src}
      width={PHOTO.w}
      height={PHOTO.h}
      alt={c.alt}
      sizes="(max-width: 767px) 94vw, 90vw"
      className="block h-auto w-full select-none"
      draggable={false}
      priority={false}
    />
  );

  return (
    <section id="pilot" className="relative border-b border-line bg-ink">
      {/* ── the takeoff roll (sticky) ─────────────────────────────── */}
      {reduce ? (
        <div className="px-5 pb-10 pt-24 md:px-10 md:pt-40">
          <h2 className="text-center text-display leading-[0.95] text-bone" style={display}>
            {c.l1} <span className="italic text-accent">{c.l2}</span>
          </h2>
          <div className="relative mx-auto mt-14 w-full max-w-[1500px] overflow-hidden rounded-[18px]">{photo}</div>
        </div>
      ) : (
        <div ref={track} style={{ height: mobile ? "260vh" : "380vh" }} className="relative">
          <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden">
            {/* the light the opening lets in */}
            <motion.div
              aria-hidden
              style={{ opacity: glow }}
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_50%_50%,rgba(255,77,31,0.28),transparent_70%)]"
            />

            {/* top readout */}
            <div dir="ltr" className="absolute inset-x-5 top-20 flex items-center justify-between text-mono text-[10.5px] uppercase tracking-[0.22em] text-bone/55 md:inset-x-10 md:top-24 md:text-[11px]">
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                {lang === "ar" ? <span dir="rtl">{c.rec}</span> : c.rec}
              </span>
              <span>{c.reg}</span>
            </div>

            {/* the horizon the headline sits on, before anything opens */}
            <motion.div aria-hidden style={{ opacity: horizonO }} className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2">
              <div className="h-px w-full bg-[linear-gradient(90deg,transparent,rgba(255,77,31,0.9)_20%,rgba(255,77,31,0.9)_80%,transparent)]" />
              <div className="absolute inset-x-[12%] -top-[5px] flex justify-between">
                {Array.from({ length: 13 }).map((_, i) => (
                  <span key={i} className={`w-px bg-accent/70 ${i % 3 === 0 ? "h-[11px]" : "h-[5px] translate-y-[3px]"}`} />
                ))}
              </div>
            </motion.div>

            {/* the photo, opening between the two lines; the instruments ride
                just under it, clear of the site's corner controls */}
            <motion.div
              ref={stage}
              style={{ scale, rotate: shake, width: mobile ? "94vw" : `min(80vw, calc(70svh * ${PHOTO.w / PHOTO.h}))` }}
              className="relative z-10 will-change-transform"
            >
              <motion.div style={{ clipPath: clip }} className="relative">
                {photo}
                <motion.div style={{ opacity: hudO }} className="absolute inset-0">
                  <Hud ladder={ladder} call={call} />
                </motion.div>
              </motion.div>

              <motion.div
                dir="ltr"
                style={{ opacity: readO }}
                className="absolute inset-x-0 top-full mt-4 grid grid-cols-3 gap-4 text-mono text-[9.5px] uppercase tracking-[0.2em] text-bone/60 md:mt-5 md:text-[11px]"
              >
                <span>
                  SPD <span ref={spd} className="tabular-nums text-accent">000</span> KT
                </span>
                <span className="text-center">
                  PITCH <span ref={pit} className="tabular-nums text-accent">+0.0</span>°
                </span>
                <span className="text-end">
                  ALT <span ref={alt} className="tabular-nums text-accent">0000</span> FT
                </span>
              </motion.div>
            </motion.div>

            {/* headline, split by the horizon */}
            <h2 className="pointer-events-none absolute inset-x-0 top-1/2 z-20 text-center text-display leading-[0.92] text-bone rtl:leading-[1.25]" style={display}>
              <motion.span style={{ y: y1, opacity: headO }} className={`absolute inset-x-0 bottom-[0.18em] block`}>
                {c.l1}
              </motion.span>
              <motion.span style={{ y: y2, opacity: headO }} className={`absolute inset-x-0 top-[0.06em] block italic text-accent`}>
                {c.l2}
              </motion.span>
            </h2>

          </div>
        </div>
      )}

      {/* ── the story ─────────────────────────────────────────────── */}
      <div className="relative mx-auto grid max-w-[1600px] grid-cols-12 gap-y-12 px-5 pb-24 pt-16 md:gap-x-10 md:px-10 md:pb-44 md:pt-28">
        <div className="col-span-12 md:col-span-6">
          <Eyebrow>{c.eyebrow}</Eyebrow>
          <h3 key={lang} className="mt-8 text-display leading-[0.95] text-bone rtl:leading-[1.3]" style={{ fontSize: "clamp(3rem, 7.4vw, 8rem)" }}>
            <RevealWords text={c.since[0]} />
            <br />
            <span className="italic text-accent">
              <RevealWords text={c.since[1]} delay={0.12} />
            </span>
          </h3>
        </div>

        <div className="col-span-12 md:col-span-6 md:pt-24">
          <p className="max-w-xl text-[clamp(1.05rem,1.35vw,1.25rem)] leading-relaxed text-bone/80">{c.p1}</p>
          <p className="mt-6 max-w-xl text-[clamp(1.05rem,1.35vw,1.25rem)] leading-relaxed text-bone/60">{c.p2}</p>

          <dl className="mt-12 max-w-xl border-t border-line">
            {c.specs.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-6 border-b border-line py-4">
                <dt className="text-mono text-[11px] uppercase tracking-[0.22em] text-bone/45 rtl:tracking-normal">{k}</dt>
                <dd className="text-end text-[15px] text-bone">{v}</dd>
              </div>
            ))}
          </dl>

          <p className="mt-12 flex items-center gap-2 text-mono text-[13px] font-bold uppercase tracking-[0.2em] text-bone rtl:tracking-normal">
            <span className="text-accent">ATC ›</span>
            {c.cleared}
            <span className="inline-block h-[1.05em] w-[0.55em] animate-pulse" style={{ background: EMBER }} />
          </p>
        </div>
      </div>

      <style>{`@keyframes pilot-call { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }`}</style>
    </section>
  );
}
