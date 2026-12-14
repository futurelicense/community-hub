/** Only in-app paths are followed from notifications; external or protocol-relative links are dropped. */
export function safeNotificationLink(link: string | null | undefined): string | null {
  if (!link || !link.startsWith("/") || link.startsWith("//") || link.startsWith("/\\"))
    return null;
  return link;
}
