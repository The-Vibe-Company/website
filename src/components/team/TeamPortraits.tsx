import Image from "next/image";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/design-system";
import { TEAM_MEMBERS, teamPortrait } from "@/lib/team";

/**
 * The portraits side by side in a hairline row, each lit in orange from below
 * and leading to its card: on the team page itself, or on `base` from
 * elsewhere. With an odd number of people, the last one takes the whole row
 * on a phone.
 */
export function TeamPortraits({ base = "", className, priority = false }: { base?: string; className?: string; priority?: boolean }) {
  const t = useTranslations("team");

  return (
    <ul className={cn("m-0 grid list-none grid-cols-2 gap-px border border-border bg-border p-0", TEAM_MEMBERS.length % 4 === 0 ? "lg:grid-cols-4" : "lg:grid-cols-3", className)}>
      {TEAM_MEMBERS.map((member) => (
        <li key={member.key} className="group/item bg-background last:odd:col-span-2 lg:last:odd:col-span-1">
          <a href={`${base}#${member.key}`} className="group block text-foreground no-underline">
            <span className="relative block aspect-[5/7] overflow-hidden group-last/item:group-odd/item:aspect-[10/9] lg:group-last/item:group-odd/item:aspect-[5/7]">
              <Image
                src={teamPortrait(member.key)}
                alt=""
                fill
                priority={priority}
                sizes="(min-width: 1024px) 24vw, 50vw"
                className="object-cover object-[42%_100%] transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
              />
              {/* The house light, thrown from under each portrait. */}
              <span
                aria-hidden="true"
                className="absolute inset-0 opacity-60 mix-blend-screen transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100"
                style={{ background: "radial-gradient(75% 45% at 50% 100%, rgb(242 115 19 / 0.75), transparent)" }}
              />
            </span>
            <span className="block border-t border-border px-4 py-5 md:px-6">
              <span className="block text-[17px] font-bold leading-[1.15] tracking-[-0.025em] md:text-[22px]">{member.name}</span>
              <span className="mt-1.5 block text-[13px] leading-[1.4] text-muted-foreground md:text-[14px]">
                {t(`members.${member.key}.role`)}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
