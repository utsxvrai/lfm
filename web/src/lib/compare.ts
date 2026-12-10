import { companyBySlug, companySlug, type Company } from "@/lib/companies";

/**
 * Head-to-head pages for searches like "aws vs azure outages". Every number is
 * a count of incidents in this archive, not a measure of reliability.
 */
export const COMPARISONS: Array<{ slug: string; title: string; companies: string[] }> = [
  { slug: "aws-vs-azure-vs-google-cloud", title: "AWS vs Azure vs Google Cloud outages", companies: ["Amazon", "Microsoft", "Google"] },
  { slug: "cloudflare-vs-aws", title: "Cloudflare vs AWS outages", companies: ["Cloudflare", "Amazon"] },
  { slug: "google-vs-microsoft", title: "Google vs Microsoft outages", companies: ["Google", "Microsoft"] },
];

export const comparisonBySlug = (slug: string) => COMPARISONS.find((c) => c.slug === slug);

export function comparisonCompanies(names: string[]): Company[] {
  return names.map((n) => companyBySlug(companySlug(n))).filter((c): c is Company => c !== undefined);
}
