export interface DonationRail {
  id: "razorpay" | "kofi" | "github";
  label: string;
  description: string;
  url: string;
}

export const DONATION_PRESETS = [3, 5, 10] as const;

export const DONATION_RAILS: DonationRail[] = [
  {
    id: "razorpay",
    label: "UPI / Cards (Razorpay)",
    description: "Zero monthly fee • UPI, RuPay, and international cards",
    url: process.env.NEXT_PUBLIC_RAZORPAY_URL || "https://razorpay.me/@repairanyfile",
  },
  {
    id: "kofi",
    label: "Ko-fi",
    description: "0% platform fee on one-time contributions",
    url: process.env.NEXT_PUBLIC_KOFI_URL || "https://ko-fi.com/repairanyfile",
  },
  {
    id: "github",
    label: "GitHub Sponsors",
    description: "Support the open-source WASM repair engine",
    url:
      process.env.NEXT_PUBLIC_GITHUB_SPONSORS_URL ||
      "https://github.com/sponsors/repairanyfile",
  },
];
