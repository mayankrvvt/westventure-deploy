export const siteConfig = {
  name: "West Ventures",
  fullName: "West Ventures Marketing Incorporation",
  tagline: "Business Services. Superior Services.",
  location: "BC, Canada",
  phone: import.meta.env.VITE_CONTACT_PHONE || "+1 (672) 258-7652",
  phoneNumbers: [
    "+1 (778) 957-2433",
    "+1 (672) 258-7652",
    "+1 (647) 947-4827",
    "+1 (902) 932-1566",
  ],
  email: import.meta.env.VITE_CONTACT_EMAIL || "sales@westventures.ca",
  // Digits only, country code first, no "+" or spaces — used to build wa.me links
  whatsapp: import.meta.env.VITE_WHATSAPP_NUMBER || "16479474827",
};