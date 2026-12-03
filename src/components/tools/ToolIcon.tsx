import {
  BankToolIcon,
  CalculatorToolIcon,
  CalendarToolIcon,
  ClockToolIcon,
  FileTextToolIcon,
  ShieldToolIcon,
  TableToolIcon,
  TrendDownToolIcon,
} from "@/components/common/Icons";
import type { ToolIconKey } from "@/types/tools";

export default function ToolIcon({ icon, className }: { icon: ToolIconKey; className?: string }) {
  switch (icon) {
    case "calendar":
      return <CalendarToolIcon className={className} />;
    case "shield":
      return <ShieldToolIcon className={className} />;
    case "clock":
      return <ClockToolIcon className={className} />;
    case "bank":
      return <BankToolIcon className={className} />;
    case "reconcile":
    case "excel":
      return <TableToolIcon className={className} />;
    case "invoice":
    case "words":
      return <FileTextToolIcon className={className} />;
    case "depreciation":
      return <TrendDownToolIcon className={className} />;
    case "gst":
    case "tds":
    case "tax":
    case "tally":
    default:
      return <CalculatorToolIcon className={className} />;
  }
}
