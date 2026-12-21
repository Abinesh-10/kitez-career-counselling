/**
 * Kitez branding. The contact details here are only the starting values: once the
 * counsellor saves her own in Admin → Profile and contact, those are used instead.
 * Leave a value empty to hide it; never publish unverified details.
 */
export const brand = {
  name: "Kitez",
  fullName: "Kitez Career Counselling",
  descriptor: "Career Counselling",
  tagline: "Discover. Explore. Choose.",
  supportingLine: "Every student has a unique potential. Every career journey deserves the right direction.",
  contact: {
    email: "",
    phone: "",
    /** WhatsApp number in international format, digits only, e.g. 919800000000 */
    whatsapp: "",
    instagramUrl: "https://www.instagram.com/premalatha.in/",
    address: "",
    hours: "",
  },
};

export const whatsappLink = (number: string) =>
  /^\d{10,15}$/.test(number)
    ? `https://wa.me/${number}?text=${encodeURIComponent("Hello Kitez, I would like to know about career counselling.")}`
    : null;

/**
 * The launch categories. The database is the source of truth once configured
 * (admins can add more); this list is used before then.
 */
export const DEFAULT_CATEGORIES = [
  {
    slug: "pcm",
    code: "PCM",
    name: "Physics, Chemistry, Mathematics",
    summary: "Beyond engineering: sciences, mathematics, technology and interdisciplinary careers.",
  },
  {
    slug: "pcb",
    code: "PCB",
    name: "Physics, Chemistry, Biology",
    summary: "Beyond MBBS: healthcare, life sciences, biotechnology and research.",
  },
  {
    slug: "designing",
    code: "Design",
    name: "Designing",
    summary: "For students exploring design disciplines and what it takes to prepare for them.",
  },
];
