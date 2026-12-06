export const seller = {
  name: "Stillroom Skincare",
  legalName: "Stillroom Skincare",
  businessAddress: "",
  supportEmail: "kawaldeep8395@gmail.com",
  supportPhone: "+91 7827608395",
  grievanceName: "",
  grievanceEmail: "kabumehra92@gmail.com",
  grievancePhone: "+91 7827608395",
};

export const stock = {
  frontPhoto: "",
  backPhoto: "",
  importerName: "",
  importerAddress: "",
  countryOfOrigin: "",
  batch: "",
  useBy: "",
  mrpPaise: null as number | null,
};

export const fulfilment = {
  deliveryAreas: "",
  deliveryEstimate: "",
  returnTerms: "",
  returnInstructions: "To request a return, email customer support with your order reference and a brief description of the issue. For damaged or incorrect items, include photos of the item and packaging if available. Keep the packaging while we review your request.",
  refundTiming: "",
};

export const previewPhoto = "/images/gallery/slide-1.jpg";
export const previewPricePaise = 169900;

export const policyLinks = [
  { slug: "shipping", label: "Shipping" },
  { slug: "returns", label: "Returns & Refunds" },
  { slug: "privacy", label: "Privacy" },
  { slug: "terms", label: "Terms" },
  { slug: "contact", label: "Contact" },
] as const;
