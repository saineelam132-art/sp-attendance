import Image from "next/image";
import { SnowflakeIcon } from "@/components/icons";

/**
 * The picture at the top of an event card / event page.
 * If the event has a poster (bannerUrl) we show it; otherwise a navy →
 * sky-blue gradient with a snowflake, which matches the cooling theme.
 */
export function EventArt({
  bannerUrl,
  name,
  className = "",
}: {
  bannerUrl: string | null;
  name: string;
  className?: string;
}) {
  if (bannerUrl) {
    return (
      <div className={`relative overflow-hidden bg-navy-900 ${className}`}>
        <Image src={bannerUrl} alt={`Poster for ${name}`} fill className="object-cover" sizes="(min-width: 768px) 50vw, 100vw" />
      </div>
    );
  }
  return (
    <div
      className={`relative overflow-hidden bg-linear-to-br from-navy-900 via-navy-700 to-ice-500 ${className}`}
      aria-hidden="true"
    >
      <SnowflakeIcon className="absolute -right-6 -bottom-8 size-40 text-white/15" />
      <SnowflakeIcon className="absolute top-4 left-5 size-8 text-ice-200/60" />
    </div>
  );
}
