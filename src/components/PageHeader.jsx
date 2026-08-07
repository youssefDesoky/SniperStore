export default function PageHeader({ title, subtitle, action }) {
  return ( 
    <div className="mb-4 flex items-start justify-between gap-3 pt-10">
      <div>
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
)}