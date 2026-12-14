export const SITE_URL = "https://www.pineappleautospa.com";

export const PHONE = { label: "(346) 200-5012", href: "tel:+13462005012", sms: "sms:+13462005012" };
export const EMAIL = "Pineappleautospa@gmail.com";
export const HOURS_SHORT = "Open 7 days · 8:30 AM – 7:30 PM";
export const HOURS = [
  { days: "Monday – Friday", time: "8:30 AM – 7:30 PM" },
  { days: "Saturday", time: "8:30 AM – 7:30 PM" },
  { days: "Sunday", time: "8:30 AM – 7:30 PM" },
];

export type LocationId = "shepherd" | "tidwell";
export const LOCATIONS: {
  id: LocationId;
  name: string;
  street: string;
  city: string;
  zip: string;
  page: string;
  directions: string;
  image: string;
  blurb: string;
}[] = [
  {
    id: "shepherd",
    name: "Montrose",
    street: "3603 S Shepherd Dr",
    city: "Houston, TX",
    zip: "77098",
    page: "/locations/montrose/",
    directions: "https://share.google/lSuSoSJtYOQdmikrX",
    image: "/images/business/pineapple-autospa-montrose-shepherd-storefront.jpg",
    blurb: "At S Shepherd and Richmond Ave — an open-air hand wash and detailing center with an on-site café.",
  },
  {
    id: "tidwell",
    name: "North Houston",
    street: "314 W Tidwell Rd",
    city: "Houston, TX",
    zip: "77091",
    page: "/locations/north-houston/",
    directions: "https://share.google/flC7vSzzjzhiP1AJD",
    image: "/images/business/pineapple-autospa-north-houston-tidwell-storefront.jpg",
    blurb: "Our first shop, just off the North Freeway (I-45). Trucks, work vehicles and big SUVs welcome.",
  },
];

export const SOCIAL = { facebook: "https://www.facebook.com/61584232520164/" };

// Tracking IDs carried over unchanged from the old site.
export const ANALYTICS = {
  googleAds: "AW-18069217579",
  leadConversion: "AW-18069217579/1aM8CIvMyqEcEKvCiahD",
  purchaseConversion: "AW-18069217579/Cx0OCJTs_rcdEKvCiahD",
  metaPixel: "981263937982674",
};

// EmailJS (public, browser-side by design) — used by the contact form, same account as the old site.
export const EMAILJS = { service: "service_hls4mmn", template: "template_15c9zkj", publicKey: "y-ZucDnSPLBvbQT0U" };

export const NAV = [
  { href: "/services/", label: "Services" },
  { href: "/memberships/", label: "Memberships" },
  { href: "/locations/", label: "Locations" },
  { href: "/gallery/", label: "Gallery" },
  { href: "/resources/", label: "Guides" },
  { href: "/about/", label: "About" },
];

export const SERVICE_PAGES = [
  { href: "/services/hand-car-wash-houston/", label: "Hand Car Wash" },
  { href: "/services/auto-detailing-packages-houston/", label: "Detailing Packages" },
  { href: "/services/interior-detailing-houston/", label: "Interior Detailing & Shampoo" },
  { href: "/services/ceramic-coating-houston/", label: "Ceramic Coating" },
  { href: "/services/paint-correction-houston/", label: "Paint Correction" },
  { href: "/services/window-tinting-houston/", label: "Window Tinting" },
  { href: "/services/clay-bar-treatment-houston/", label: "Clay Bar Treatment" },
];

export const REVIEWS = [
  { name: "Ashley Comeaux", text: "Great service and very friendly employees. I would absolutely recommend Pineapple Autospa to anyone in Houston looking for a reliable, quality car wash." },
  { name: "Erin Spivey", text: "Highly RECOMMENDED and very fast reliable car wash I've ever been to. Thanks Josue — you went above and beyond. My car looked brand new coming out." },
  { name: "Cande Cruz", text: "Great service, my truck came out looking like new!!!!! The team was thorough and professional from start to finish. Will definitely be back every week." },
];

// Owner's claim carried over from the old site — confirm before launch.
export const GOOGLE_RATING = "4.8";
