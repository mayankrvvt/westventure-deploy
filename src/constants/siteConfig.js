export const siteConfig = {
  name: "West Ventures",
  fullName: "West Ventures Marketing Incorporation",
  tagline: "Business Services. Superior Services.",
  location: "BC, Canada",
  phone: import.meta.env.VITE_CONTACT_PHONE || "+1 (672) 258-7652",
  phoneNumbers: [
    {
      number: "+1 (672) 258-7652",
      label: "Cell phone and WhatsApp",
    },
    {
      number: "+1 (647) 947-4827",
      label: "Ontario, WhatsApp and cell phone",
    },
    {
      number: "+1 (778) 957-2433",
      label: "BC only, WhatsApp",
    },
    {
      number: "+1 (902) 932-1566",
      label:
        "WhatsApp only, East Coast: Nova Scotia, Prince Edward Island and New Brunswick",
    },
  ],
  email: import.meta.env.VITE_CONTACT_EMAIL || "sales@westventures.ca",
  // Digits only, country code first, no "+" or spaces — used to build wa.me links
  whatsapp: import.meta.env.VITE_WHATSAPP_NUMBER || "16479474827",
};