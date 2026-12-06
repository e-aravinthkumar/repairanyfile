import type { MediaProbeResult, VerificationStatus } from "../types/repair";

/**
 * Updates the container-level verification status using the browser's native
 * media probe result when available. Non-media formats pass `undefined` and
 * preserve their Rust-assigned status.
 */
export function resolveVerificationStatus(
  current: VerificationStatus,
  afterProbe?: MediaProbeResult,
): VerificationStatus {
  if (!afterProbe) {
    return current;
  }
  return afterProbe.decodable ? "verified_decodable" : "unreadable";
}
