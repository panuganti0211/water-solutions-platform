import { ChevronDown, ChevronRight, Layers } from "lucide-react";
import { useState } from "react";

function CategoryBranch({ node, selectedCategoryId, onSelect, depth = 0 }) {
  const hasChildren = Boolean(node.children && node.children.length > 0);
  const [expanded, setExpanded] = useState(true);
  const isSelected = selectedCategoryId === node._id;

  return (
    <div>
      <div
        className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-sm transition ${
          isSelected
            ? "bg-sky-700 font-semibold text-white shadow-xs"
            : "text-slate-700 hover:bg-sky-50 hover:text-sky-900"
        }`}
        style={{ paddingLeft: `${depth * 14 + 10}px` }}
      >
        <button
          type="button"
          onClick={() => onSelect(node)}
          className="flex flex-1 items-center justify-between gap-2 text-left"
        >
          <span className="truncate">{node.name}</span>
          {typeof node.productCount === "number" && node.productCount > 0 ? (
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                isSelected ? "bg-sky-600 text-sky-50" : "bg-slate-100 text-slate-600"
              }`}
            >
              {node.productCount}
            </span>
          ) : null}
        </button>
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
            className={`ml-1 rounded p-0.5 ${isSelected ? "hover:bg-sky-600" : "hover:bg-sky-100"}`}
          >
            {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        ) : null}
      </div>
      {hasChildren && expanded ? (
        <div className="mt-0.5 space-y-0.5">
          {node.children.map((child) => (
            <CategoryBranch
              key={child._id}
              node={child}
              selectedCategoryId={selectedCategoryId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function CategoryTreeNav({
  categories,
  selectedCategoryId,
  onSelectAll,
  onSelectCategory,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-3">
        <Layers className="h-4 w-4 text-sky-700" />
        <h2 className="text-sm font-bold tracking-wide text-slate-900 uppercase">Categories</h2>
      </div>
      <div className="space-y-1">
        <button
          type="button"
          onClick={onSelectAll}
          className={`w-full rounded-xl px-3 py-2 text-left text-sm transition ${
            !selectedCategoryId
              ? "bg-sky-700 font-semibold text-white"
              : "text-slate-700 hover:bg-sky-50 hover:text-sky-900"
          }`}
        >
          All Products
        </button>
        {categories.map((cat) => (
          <CategoryBranch
            key={cat._id}
            node={cat}
            selectedCategoryId={selectedCategoryId}
            onSelect={onSelectCategory}
          />
        ))}
      </div>
    </div>
  );
}
