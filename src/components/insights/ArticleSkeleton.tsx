import { cn } from "@/components/common/helper";

function Bar({ className, round = "rounded-lg" }: { className: string; round?: string }) {
  return <div className={cn("bg-[#e6ebf5]", round, className)} />;
}

/** Grey outline of an article (title, date row, picture, text, sidebar) in the real page's sizes, shown while the article loads. */
export default function ArticleSkeleton() {
  return (
    <div role="status" className="container-x pt-[104px] pb-[var(--section-gap)] lg:pt-[174px]">
      <span className="sr-only">Loading article</span>
      <div aria-hidden className="mx-auto grid max-w-[1138px] animate-pulse gap-8 motion-reduce:animate-none lg:grid-cols-[minmax(0,744px)_minmax(0,364px)] lg:justify-between lg:gap-x-8">
        <div className="min-w-0">
          <Bar className="h-8 w-full lg:h-[52px]" />
          <Bar className="mt-3 h-8 w-3/5 lg:mt-4 lg:h-[52px]" />
          <div className="mt-6 flex items-center gap-5 lg:mt-7">
            <Bar className="h-6 w-32" />
            <Bar className="h-6 w-20" />
            <Bar round="rounded-full" className="ml-auto size-10" />
          </div>
          <Bar round="rounded-2xl" className="mt-5 aspect-[744/488] w-full lg:mt-6" />
          <div className="mt-6 flex flex-col gap-3.5 lg:mt-8">
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-11/12" />
            <Bar className="h-4 w-4/5" />
            <Bar className="mt-6 h-8 w-1/2" />
            <Bar className="h-4 w-full" />
            <Bar className="h-4 w-10/12" />
            <Bar className="h-4 w-3/5" />
          </div>
        </div>

        <div className="hidden lg:flex lg:flex-col lg:gap-[30px]">
          <div className="rounded-2xl border border-[#e6ebf5] px-[17px] pt-[21px] pb-[26px]">
            <Bar className="h-6 w-3/5" />
            {["w-1/2", "w-3/4", "w-2/3", "w-3/5", "w-2/5"].map((w) => (
              <Bar key={w} className={cn("mt-5 h-4", w)} />
            ))}
          </div>
          <div>
            <Bar className="h-6 w-3/5" />
            <div className="mt-[18px] flex gap-[11px]">
              {[0, 1, 2, 3].map((i) => (
                <Bar key={i} round="rounded-full" className="size-12" />
              ))}
            </div>
          </div>
          <Bar round="rounded-2xl" className="h-[170px] w-full" />
        </div>
      </div>
    </div>
  );
}
