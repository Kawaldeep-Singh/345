export const seller = {
  name: "Stillroom Skincare",
  legalName: "Kawaldeep Singh",
  businessAddress: "",
  supportEmail: "kawaldeep8395@gmail.com",
  supportPhone: "+91 7827608395",
  grievanceName: "Kawaldeep Singh",
  grievanceEmail: "kabumehra92@gmail.com",
  grievancePhone: "+91 7827608395",
};

export const stock = {
  initialQuantity: 500,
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
  deliveryAreas: "Orders are dispatched from Gurugram (Gurgaon), Haryana. Please contact customer support to confirm courier availability for your delivery PIN code before ordering.",
  deliveryEstimate: "Estimated delivery within 5 days of order confirmation. Delivery times may vary by destination and courier availability.",
  returnTerms: "Request a return within 3 days of delivery. For a change-of-mind return, the product must be unused, unopened and in its original packaging. Contact us for damaged, defective or incorrect items even if the packaging has been opened. We cover return shipping for damaged, defective or incorrect items; customers cover shipping for change-of-mind returns. These terms do not limit applicable consumer rights.",
  returnInstructions: "To request a return, email customer support with your order reference and a brief description of the issue. For damaged or incorrect items, include photos of the item and packaging if available. Keep the packaging while we review your request.",
  refundTiming: "Approved refunds are initiated to the original payment method within 3 working days of approval, following receipt and inspection where a return is required. Your bank or payment provider may take additional time to credit the amount.",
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
