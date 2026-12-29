/**
 * Everything the site is built on, for the credits modal under the frame
 * (credits-dialog.tsx). The docs' Credits page (content/docs/credits.mdx and
 * credits.th.mdx) lists the same names; tests/credits.test.ts checks they
 * stay in step.
 */
export type Localized = { en: string; th: string };

export type Credit = {
  name: string;
  href: string;
  /** Who made it, when it isn't in the name. */
  by?: string;
  use: Localized;
  license?: string;
  /** More sites for the same thing, as small labelled links after the name. */
  links?: { label: string; href: string }[];
};

export type CreditSection = {
  title: Localized;
  items: Credit[];
  note?: Localized;
};

const lyrics: Localized = {
  en: "Synced lyrics, through the API",
  th: "เนื้อเพลงที่ขึ้นตามจังหวะ ผ่าน API",
};

export const CREDIT_SECTIONS: CreditSection[] = [
  {
    title: { en: "Framework and tools", th: "เฟรมเวิร์กและเครื่องมือ" },
    items: [
      {
        name: "Next.js",
        href: "https://nextjs.org",
        by: "Vercel",
        use: {
          en: "The app framework and server",
          th: "เฟรมเวิร์กและเซิร์ฟเวอร์ของเว็บ",
        },
        license: "MIT",
      },
      {
        name: "React",
        href: "https://react.dev",
        by: "Meta",
        use: { en: "The interface", th: "หน้าตาเว็บ" },
        license: "MIT",
      },
      {
        name: "TypeScript",
        href: "https://www.typescriptlang.org",
        by: "Microsoft",
        use: { en: "The language", th: "ภาษาที่เขียน" },
        license: "Apache-2.0",
      },
      {
        name: "Tailwind CSS",
        href: "https://tailwindcss.com",
        by: "Tailwind Labs",
        use: { en: "Styling", th: "การจัดสไตล์" },
        license: "MIT",
      },
      {
        name: "Bun",
        href: "https://bun.sh",
        use: {
          en: "Installing packages and running the tests",
          th: "ติดตั้งแพ็กเกจและรันเทสต์",
        },
        license: "MIT",
      },
      {
        name: "ESLint",
        href: "https://eslint.org",
        use: { en: "Linting", th: "ตรวจโค้ด" },
        license: "MIT",
      },
      {
        name: "Prettier",
        href: "https://prettier.io",
        use: { en: "Formatting", th: "จัดรูปแบบโค้ด" },
        license: "MIT",
      },
      {
        name: "Elysia",
        href: "https://elysiajs.com",
        use: { en: "The API the live data comes from", th: "API ที่ข้อมูลสดดึงมา" },
        license: "MIT",
      },
    ],
  },
  {
    title: { en: "Interface", th: "หน้าตาเว็บ" },
    items: [
      {
        name: "shadcn/ui",
        href: "https://ui.shadcn.com",
        use: {
          en: "Buttons, tooltips, dialogs and other base components",
          th: "ปุ่ม tooltip หน้าต่าง และคอมโพเนนต์พื้นฐานอื่น ๆ",
        },
        license: "MIT",
      },
      {
        name: "Radix UI",
        href: "https://www.radix-ui.com",
        use: {
          en: "The accessible primitives under them",
          th: "พื้นฐานที่รองรับการเข้าถึงซึ่งอยู่เบื้องหลัง",
        },
        license: "MIT",
      },
      {
        name: "Animate UI",
        href: "https://animate-ui.com",
        by: "Elliot Sutton",
        use: {
          en: "Animated dialog, select and tooltip components",
          th: "คอมโพเนนต์หน้าต่าง ตัวเลือก และ tooltip แบบมีแอนิเมชัน",
        },
        license: "MIT + Commons Clause",
      },
      {
        name: "Motion",
        href: "https://motion.dev",
        use: { en: "Animations and transitions", th: "แอนิเมชันและการเปลี่ยนหน้า" },
        license: "MIT",
      },
      {
        name: "React Bits",
        href: "https://reactbits.dev",
        use: {
          en: "ShapeGrid, the interactive grid background, and the click, page and typing sounds (Sound Lab)",
          th: "ShapeGrid พื้นหลังตารางแบบโต้ตอบได้ และเสียงคลิก เสียงเปลี่ยนหน้า และเสียงพิมพ์ (Sound Lab)",
        },
        license: "MIT + Commons Clause",
      },
      {
        name: "Curet Icons",
        href: "https://ui.cur.et",
        use: { en: "Interface icons", th: "ไอคอนในหน้าเว็บ" },
      },
      {
        name: "LogoForge",
        href: "https://logoforge.terravidhal.me",
        use: {
          en: "Brand logos in the navbar, status widgets and tech stack",
          th: "โลโก้แบรนด์ในแถบนำทาง วิดเจ็ตสถานะ และรายการเครื่องมือ",
        },
      },
      {
        name: "country-flag-icons",
        href: "https://gitlab.com/catamphetamine/country-flag-icons",
        use: { en: "Flags beside languages", th: "ธงข้างชื่อภาษา" },
        license: "MIT",
      },
      {
        name: "Devicon",
        href: "https://devicon.dev",
        use: { en: "Programming language logos", th: "โลโก้ภาษาโปรแกรม" },
        license: "MIT",
      },
      {
        name: "class-variance-authority",
        href: "https://cva.style",
        use: { en: "Component variants", th: "รูปแบบต่าง ๆ ของคอมโพเนนต์" },
        license: "Apache-2.0",
      },
      {
        name: "tw-animate-css",
        href: "https://github.com/Wombosvideo/tw-animate-css",
        use: {
          en: "Tailwind animation utilities",
          th: "คลาสแอนิเมชันสำหรับ Tailwind",
        },
        license: "MIT",
      },
    ],
    note: {
      en: "Brand names and logos are trademarks of their owners.",
      th: "ชื่อและโลโก้แบรนด์เป็นเครื่องหมายการค้าของเจ้าของ",
    },
  },
  {
    title: { en: "Docs", th: "เอกสาร" },
    items: [
      {
        name: "Fumadocs",
        href: "https://fumadocs.dev",
        by: "Fuma Nama",
        use: {
          en: "The docs, their search, and the API reference",
          th: "เอกสาร การค้นหา และ API reference",
        },
        license: "MIT",
      },
      {
        name: "MDX",
        href: "https://mdxjs.com",
        use: {
          en: "Writing pages in Markdown with components",
          th: "เขียนหน้าด้วย Markdown ที่ใส่คอมโพเนนต์ได้",
        },
        license: "MIT",
      },
      {
        name: "Turndown",
        href: "https://github.com/mixmark-io/turndown",
        use: { en: "The Markdown versions of pages", th: "หน้าเว็บฉบับ Markdown" },
        license: "MIT",
      },
      {
        name: "domino",
        href: "https://github.com/mixmark-io/domino",
        use: {
          en: "Reading pages for their Markdown versions",
          th: "อ่านหน้าเว็บเพื่อทำฉบับ Markdown",
        },
        license: "BSD-2-Clause",
      },
    ],
  },
  {
    title: { en: "Fonts", th: "ฟอนต์" },
    items: [
      {
        name: "Geist",
        href: "https://vercel.com/font",
        by: "Vercel, with basement.studio",
        use: { en: "The base sans-serif", th: "ฟอนต์ sans-serif หลัก" },
        license: "OFL-1.1",
      },
      {
        name: "Poppins",
        href: "https://github.com/itfoundry/Poppins",
        by: "Indian Type Foundry",
        use: { en: "Latin text", th: "ตัวอักษรละติน" },
        license: "OFL-1.1",
      },
      {
        name: "Prompt",
        href: "https://github.com/cadsondemak/Prompt",
        by: "Cadson Demak",
        use: { en: "Thai text", th: "ภาษาไทย" },
        license: "OFL-1.1",
      },
      {
        name: "M PLUS Rounded 1c",
        href: "https://github.com/coz-m/MPLUS_FONTS",
        by: "The Rounded M+ Project",
        use: { en: "Japanese text", th: "ภาษาญี่ปุ่น" },
        license: "OFL-1.1",
      },
      {
        name: "LINE Seed Sans KR",
        href: "https://seed.line.me",
        by: "LY Corporation",
        use: { en: "Korean text", th: "ภาษาเกาหลี" },
        license: "OFL-1.1",
      },
      {
        name: "Noto Sans",
        href: "https://fonts.google.com/noto",
        by: "Google",
        use: {
          en: "Fallback for Japanese, Chinese and Korean",
          th: "ฟอนต์สำรองสำหรับภาษาญี่ปุ่น จีน และเกาหลี",
        },
        license: "OFL-1.1",
      },
    ],
  },
  {
    title: { en: "Live data", th: "ข้อมูลสด" },
    items: [
      {
        name: "Discord",
        href: "https://discord.com",
        use: {
          en: "The profile, status, Server Tag and activities",
          th: "โปรไฟล์ สถานะ Server Tag และกิจกรรม",
        },
      },
      {
        name: "Spotify",
        href: "https://spotify.com",
        use: { en: "The track playing now", th: "เพลงที่กำลังเล่น" },
      },
      { name: "LRCLIB", href: "https://lrclib.net", use: lyrics },
      { name: "lrc.red", href: "https://lrc.red", use: lyrics },
      { name: "Spicy Lyrics", href: "https://spicylyrics.org", use: lyrics },
      { name: "Musixmatch", href: "https://www.musixmatch.com", use: lyrics },
      {
        name: "GitHub",
        href: "https://github.com",
        use: {
          en: "Repositories, stars and forks",
          th: "repository ดาว และ fork",
        },
      },
      {
        name: "github-contributions-api",
        href: "https://github.com/grubersjoe/github-contributions-api",
        by: "Jonathan Gruber",
        use: { en: "The contribution calendar", th: "ปฏิทินการมีส่วนร่วม" },
      },
      {
        name: "pronouns.page",
        href: "https://en.pronouns.page",
        use: {
          en: "The explanations behind the pride flags",
          th: "คำอธิบายของธงไพรด์",
        },
      },
      {
        name: "Vercel Analytics",
        href: "https://vercel.com/analytics",
        use: {
          en: "Anonymous visit counts and page speed",
          th: "จำนวนผู้เข้าชมแบบไม่ระบุตัวตนและความเร็วของหน้า",
        },
      },
    ],
    note: {
      en: "Lyrics belong to their songwriters and publishers.",
      th: "เนื้อเพลงเป็นของผู้แต่งและผู้จัดพิมพ์",
    },
  },
  {
    title: {
      en: "Music videos and art",
      th: "มิวสิกวิดีโอและภาพ",
    },
    items: [
      {
        name: "Project SEKAI COLORFUL STAGE! feat. Hatsune Miku",
        href: "https://pjsekai.sega.jp",
        // One game, two servers: Japan, and Global (Hatsune Miku: Colorful Stage).
        links: [
          { label: "Japan", href: "https://pjsekai.sega.jp" },
          { label: "Global", href: "https://colorfulstage.com" },
        ],
        by: "© SEGA / © Colorful Palette Inc. / © Crypton Future Media, INC. www.piapro.net All rights reserved.",
        use: {
          en: "Background music videos, background images, profile pictures and chibi characters",
          th: "มิวสิกวิดีโอพื้นหลัง ภาพพื้นหลัง รูปโปรไฟล์ และตัวละครจิบิ",
        },
      },
      {
        name: "Algorhythm Project",
        href: "https://www.youtube.com/@AlgorhythmProject",
        use: { en: "Music videos", th: "มิวสิกวิดีโอ" },
      },
      {
        name: "Lumina Project",
        href: "https://www.youtube.com/@LuminaVProject",
        use: { en: "Music videos", th: "มิวสิกวิดีโอ" },
      },
      {
        name: "FromILLUSION",
        href: "https://www.youtube.com/@fromILLUSION",
        use: { en: "Music videos", th: "มิวสิกวิดีโอ" },
      },
    ],
    note: {
      en: "They belong to their owners and are shown here as a fan. The songs belong to their artists and labels.",
      th: "ทั้งหมดเป็นของเจ้าของ และนำมาแสดงในฐานะแฟน ตัวเพลงเป็นของศิลปินและค่ายเพลง",
    },
  },
];
