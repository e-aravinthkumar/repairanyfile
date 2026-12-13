export interface DonationRail {
  id: "dodo" | "razorpay" | "kofi" | "github";
  label: string;
  description: string;
  url: string;
}

export const DONATION_PRESETS = [3, 5, 10] as const;

const ALL_RAILS: DonationRail[] = [
  {
    id: "dodo",
    label: "Send a One-Time Tip (International)",
    description: "Global cards, Apple Pay & Google Pay",
    url:
      process.env.NEXT_PUBLIC_DODO_URL ||
      "https://checkout.dodopayments.com/buy/pdt_0NtzxQo2yXQbDb3Gc8Eey?quantity=1&redirect_url=https://www.repairanyfile.com%2F&showDiscounts=false",
  },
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
