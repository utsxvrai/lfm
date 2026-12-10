import { SITE } from "@/lib/site";

type Link = { name: string; path: string };

/**
 * JSON-LD for a page that lists other pages: a CollectionPage whose main
 * entity is the list, plus the breadcrumb trail that leads to it.
 */
export function collectionLd({
  name,
  path,
  items,
  crumbs = [],
}: {
  name: string;
  path: string;
  items: Link[];
  /** Parents between home and this page, e.g. [{ name: "Companies", path: "/companies" }]. */
  crumbs?: Link[];
}) {
  const url = `${SITE}${path}`;
  const trail = [{ name: "Stories", path: "" }, ...crumbs, { name, path }];
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name,
      url,
      isPartOf: { "@id": `${SITE}/#website` },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: items.length,
        itemListElement: items.map((x, n) => ({
          "@type": "ListItem",
          position: n + 1,
          url: `${SITE}${x.path}`,
          name: x.name,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: trail.map((x, n) => ({
        "@type": "ListItem",
        position: n + 1,
        name: x.name,
        item: `${SITE}${x.path}` || SITE,
      })),
    },
  ];
}

export const incidentLink = (i: { slug: string; title: string }): Link => ({
  name: i.title,
  path: `/incidents/${i.slug}`,
});
