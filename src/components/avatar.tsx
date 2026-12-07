import { createAvatar } from "@dicebear/core";
import * as notionists from "@dicebear/notionists";
import { cn } from "@/lib/utils";

const cache = new Map<string, string>();

function dicebear(seed: string) {
  let uri = cache.get(seed);
  if (!uri) {
    uri = createAvatar(notionists, { seed, backgroundColor: ["dce5ff", "ffe1ea", "fff1cc", "ddf6e7"] }).toDataUri();
    cache.set(seed, uri);
  }
  return uri;
}

/** Round avatar with a white die-cut rim (DESIGN.md §5.1). Seed avatars are illustrations, never photos. */
export function Avatar({
  seed,
  url,
  name,
  size = 56,
  className,
}: {
  seed?: string | null;
  url?: string | null;
  name: string;
  size?: number;
  className?: string;
}) {
  const src = url || dicebear(seed || name);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- data URIs and OAuth avatars; sizes are fixed so no CLS
    <img
      src={src}
      alt={`Avatar ${name}`}
      width={size}
      height={size}
      className={cn("shrink-0 rounded-full border-2 border-ink bg-white object-cover shadow-[0_0_0_3px_#fff]", className)}
      style={{ width: size, height: size }}
    />
  );
}
