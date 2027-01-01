export default function SummaryFields({ summary }) {
  return <dl className="divide-y divide-slate-200 dark:divide-slate-700 text-sm">
    {['diagnosis', 'prescription', 'treatment'].map(field => (
      <div key={field} className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2.5">
        <dt className="capitalize text-slate-600 dark:text-slate-300">{field}</dt>
        <dd className="font-semibold">{summary[field]}</dd>
      </div>
    ))}
  </dl>;
}
