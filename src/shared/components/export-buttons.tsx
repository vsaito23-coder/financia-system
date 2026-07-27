import { Button } from "@/components/ui/button";

const FORMAT_LABELS: Record<string, string> = {
  pdf: "Exportar PDF",
  xlsx: "Exportar Excel",
};

/** Links de download (GET) para os route handlers de exportação — sem estado, renderiza no servidor. */
export function ExportButtons({
  baseHref,
  params,
  formats,
}: {
  baseHref: string;
  params: Record<string, string | undefined>;
  formats: ("pdf" | "xlsx")[];
}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }

  return (
    <div className="flex items-center gap-2">
      {formats.map((format) => {
        const href = `${baseHref}?format=${format}&${query.toString()}`;
        return (
          <Button key={format} variant="outline" size="sm" asChild>
            <a href={href}>{FORMAT_LABELS[format]}</a>
          </Button>
        );
      })}
    </div>
  );
}
