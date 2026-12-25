/** head() metadata for an app page. Signed-in pages are not for search engines. */
export function pageHead(title: string, description: string, index = false) {
  const full = `${title} · AI Automation Platform`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...(index ? [] : [{ name: "robots", content: "noindex" }]),
    ],
  };
}
