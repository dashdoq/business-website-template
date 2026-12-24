import Image from "next/image";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";

export function Avatar({ name, imageKey, className }: { name: string; imageKey: string | null; className?: string }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-sage font-serif text-xl text-white", className)}>
      {imageKey ? <Image src={mediaUrl(imageKey)} alt="" fill sizes="8rem" className="object-cover" /> : <span aria-hidden>{[...name][0]?.toUpperCase()}</span>}
    </span>
  );
}
