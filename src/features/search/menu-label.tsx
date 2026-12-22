// Keep links crawlable. Google reads data-nosnippet and Yandex reads the paired comments.
export function MenuLabel({ children, decorative }: { children: string; decorative?: boolean }) {
  const text = children.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return <span data-nosnippet="" aria-hidden={decorative}
    dangerouslySetInnerHTML={{ __html: `<!--noindex-->${text}<!--/noindex-->` }} />;
}
