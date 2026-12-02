import { ClockIcon, CountdownIcon, ReportIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";
import type { AboutIcon, AboutPoint } from "@/types/home";

const icons: Record<AboutIcon, typeof ClockIcon> = {
  countdown: CountdownIcon,
  clock: ClockIcon,
  report: ReportIcon,
};

/** Icon (50px) + title (Britti 20/20) + copy (Inter 18/27), 16px vertical padding, gradient hairline below. */
export default function AboutPointItem({ point, last }: { point: AboutPoint; last?: boolean }) {
  const Icon = icons[point.icon];
  return (
    <li
      className={cn(
        "flex items-start gap-5 py-4 sm:gap-[39px]",
        !last && "border-b border-transparent [border-image:linear-gradient(90deg,#1256ff,rgb(1_1_1/0.2))_1]",
      )}
    >
      <Icon className="h-[50px] w-[49px] shrink-0" />
      <div className="flex flex-col gap-2.5">
        <h3 className="font-heading text-[20px] leading-5 font-semibold text-ink-black">{point.title}</h3>
        <p className="text-lead">{point.text}</p>
      </div>
    </li>
  );
}
