type JsonLdProps = {
  data: Record<string, unknown> | Record<string, unknown>[];
};

/** Structured data for crawlers — safe in document body or head. */
export function SeoJsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
