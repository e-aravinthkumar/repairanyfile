export interface DonationRail {
  id: "razorpay" | "kofi" | "github";
  label: string;
  description: string;
  url: string;
}

export const DONATION_PRESETS = [3, 5, 10] as const;

const ALL_RAILS: DonationRail[] = [
  {
    id: "github",
    label: "GitHub Sponsors",
    description: "International cards • Support the open-source WASM engine",
    url:
      process.env.NEXT_PUBLIC_GITHUB_SPONSORS_URL ||
      "https://github.com/sponsors/e-aravinthkumar",
  },
  {
    id: "razorpay",
    label: "Send a One-Time Tip (India Only)",
    description: "One-time tip • UPI, RuPay, and Indian cards",
    url: process.env.NEXT_PUBLIC_RAZORPAY_URL || "https://rzp.io/rzp/p1rnplzq",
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
];

export const DONATION_RAILS: DonationRail[] = ALL_RAILS;
