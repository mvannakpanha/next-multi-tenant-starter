import { getTranslations } from "next-intl/server";

export async function PagePlaceholder({ navKey }: { navKey: string }) {
  const t = await getTranslations("nav");
  const tCommon = await getTranslations("common");

  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-2xl font-semibold tracking-tight">{t(navKey)}</h2>
      <p className="text-sm text-muted-foreground">{tCommon("comingSoon")}</p>
    </div>
  );
}
