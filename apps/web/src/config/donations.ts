export interface DonationRail {
  id: "razorpay" | "kofi" | "github";
  label: string;
  description: string;
  url: string;
}

export const DONATION_PRESETS = [3, 5, 10] as const;

const ALL_RAILS: DonationRail[] = [
  {
    id: "razorpay",
    label: "UPI / Cards (Razorpay)",
    description: "Zero monthly fee • UPI, RuPay, and international cards",
    url: process.env.NEXT_PUBLIC_RAZORPAY_URL || "https://rzp.io/rzp/zYG531VB",
  },
  ...(process.env.NEXT_PUBLIC_KOFI_URL
    ? [
        {
          id: "kofi" as const,
          label: "Ko-fi",
          description: "0% platform fee on one-time contributions",
          url: process.env.NEXT_PUBLIC_KOFI_URL,
        },
      ]
    : []),
  {
    id: "github",
    label: "GitHub Sponsors",
    description: "Support the open-source WASM repair engine",
    url:
      process.env.NEXT_PUBLIC_GITHUB_SPONSORS_URL ||
      "https://github.com/sponsors/e-aravinthkumar",
  },
];

export const DONATION_RAILS: DonationRail[] = ALL_RAILS;
