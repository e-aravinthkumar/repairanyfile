export interface SponsorshipChannel {
  id: "bmc" | "dodo" | "razorpay" | "kofi" | "github";
  label: string;
  description: string;
  regionTag?: string;
  url: string;
  primary?: boolean;
}

const ALL_CHANNELS: SponsorshipChannel[] = [
  {
    id: "bmc",
    label: "Buy Me a Coffee",
    description: "One-time or monthly · Cards, Apple Pay & Google Pay",
    url:
      process.env.NEXT_PUBLIC_BMC_URL || "https://buymeacoffee.com/aravinth",
    primary: true,
  },
  {
    id: "dodo",
    label: "Direct Contribution",
    description: "One-time · Global cards, Apple Pay & Google Pay",
    regionTag: "INTL",
    url:
      process.env.NEXT_PUBLIC_DODO_URL ||
      "https://checkout.dodopayments.com/buy/pdt_0NtzxQo2yXQbDb3Gc8Eey?quantity=1&redirect_url=https://www.repairanyfile.com%2F&showDiscounts=false",
  },
  {
    id: "github",
    label: "GitHub Sponsors",
    description: "Sponsor ongoing work on the open-source WASM engine",
    regionTag: "OSS",
    url:
      process.env.NEXT_PUBLIC_GITHUB_SPONSORS_URL ||
      "https://github.com/sponsors/e-aravinthkumar",
  },
  {
    id: "razorpay",
    label: "Direct Contribution",
    description: "One-time · UPI, RuPay, and Indian cards",
    regionTag: "UPI · IN",
    url: process.env.NEXT_PUBLIC_RAZORPAY_URL || "https://rzp.io/rzp/p1rnplzq",
  },
  ...(process.env.NEXT_PUBLIC_KOFI_URL
    ? [
        {
          id: "kofi" as const,
          label: "Ko-fi",
          description: "0% platform fee on one-time contributions",
          regionTag: "INTL",
          url: process.env.NEXT_PUBLIC_KOFI_URL,
        },
      ]
    : []),
];

export const SPONSORSHIP_CHANNELS: SponsorshipChannel[] = ALL_CHANNELS;
