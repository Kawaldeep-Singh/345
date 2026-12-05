export const seller = {
  name: "Stillroom Skincare",
  legalName: "",
  businessAddress: "",
  supportEmail: "",
  supportPhone: "",
  grievanceName: "",
  grievanceEmail: "",
  grievancePhone: "",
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
  returnInstructions: "",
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
