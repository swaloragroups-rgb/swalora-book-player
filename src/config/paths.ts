/** Link to a file in public/. Full URLs are left alone. */
export function bookUrl(link: string): string {
  if (/^(https?:|data:|blob:)/i.test(link)) return link;
  return `./${link.replace(/^\.?\/+/, "")}`;
}
