export interface Supporter {
  /** Public display name or GitHub handle (only added with explicit opt-in). */
  name: string;
  role: "Sponsor" | "Contributor";
  /** Optional profile or website URL. */
  url?: string;
  /** Optional short note (e.g. "Early supporter" or "MP4 moov fix"). */
  note?: string;
}

/**
 * Opted-in sponsors (Razorpay / GitHub Sponsors) and code contributors.
 * Add entries only when a supporter explicitly provides a public name/handle.
 */
export const SUPPORTERS: Supporter[] = [];
