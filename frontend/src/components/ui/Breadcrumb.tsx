import { ArrowLeft, ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  onBack?: () => void;
}

/**
 * Reusable breadcrumb navigation bar for inline detail and form sub-views.
 */
export default function Breadcrumb({ items, onBack }: BreadcrumbProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-white/10">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>
      )}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <div key={`${item.label}-${idx}`} className="flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="w-4 h-4 text-[#94A3B8]/60" />}
              {item.onClick && !isLast ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ) : (
                <span className={isLast ? 'font-semibold text-[#F8FAFC]' : 'text-[#94A3B8]'}>
                  {item.label}
                </span>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}
