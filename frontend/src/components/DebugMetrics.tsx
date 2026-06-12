
interface DebugMetricsProps {
  maxMonth: number;
  yoyInvoicedChange: number;
  categoryCount: number;
}

export function DebugMetrics({ maxMonth, yoyInvoicedChange, categoryCount }: DebugMetricsProps) {
  return (
    <div className="bg-red-50 p-4 border border-red-200 mt-4 rounded-md text-red-900 text-left">
      <h3 className="font-bold mb-2">VALIDATION GATE: DebugMetrics</h3>
      <pre className="text-sm whitespace-pre-wrap">
{JSON.stringify({
  maxMonth,
  "yoyInvoicedChange (%)": yoyInvoicedChange,
  categoryCount
}, null, 2)}
      </pre>
    </div>
  );
}
