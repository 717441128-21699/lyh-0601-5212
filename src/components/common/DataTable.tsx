import { type ReactNode, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import Empty from "@/components/Empty";

export interface Column<T> {
  key: string;
  title: string;
  width?: string | number;
  render?: (row: T) => ReactNode;
  align?: "left" | "center" | "right";
}

interface DataTableProps<T> {
  columns: Column<T>[];
  dataSource: T[];
  rowKey: keyof T | ((row: T) => string);
  selectable?: boolean;
  rowClassName?: (row: T, index: number) => string | undefined;
  onSelectionChange?: (keys: string[]) => void;
  selectedRowKeys?: string[];
  bordered?: boolean;
}

export default function DataTable<T extends object>({
  columns,
  dataSource,
  rowKey,
  selectable = false,
  rowClassName,
  onSelectionChange,
  selectedRowKeys = [],
  bordered = true,
}: DataTableProps<T>) {
  const [internalSelected, setInternalSelected] = useState<string[]>([]);

  const selected = onSelectionChange ? selectedRowKeys : internalSelected;

  const getRowKey = (row: T, index: number): string => {
    if (typeof rowKey === "function") return rowKey(row);
    const val = (row as Record<string, unknown>)[rowKey as string];
    return val !== undefined ? String(val) : `row-${index}`;
  };

  const allKeys = useMemo(
    () => dataSource.map((row, i) => getRowKey(row, i)),
    [dataSource]
  );

  const isAllSelected = allKeys.length > 0 && allKeys.every((k) => selected.includes(k));
  const isIndeterminate = selected.length > 0 && !isAllSelected;

  const toggleAll = () => {
    const newSelected = isAllSelected ? [] : [...allKeys];
    if (onSelectionChange) onSelectionChange(newSelected);
    else setInternalSelected(newSelected);
  };

  const toggleRow = (key: string) => {
    const newSelected = selected.includes(key)
      ? selected.filter((k) => k !== key)
      : [...selected, key];
    if (onSelectionChange) onSelectionChange(newSelected);
    else setInternalSelected(newSelected);
  };

  if (dataSource.length === 0) {
    return (
      <div
        className={cn(
          "rounded-lg overflow-hidden",
          bordered && "border border-dark-600 bg-dark-700"
        )}
      >
        <div className="h-[300px]">
          <Empty />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg overflow-hidden",
        bordered && "border border-dark-600 bg-dark-700"
      )}
    >
      <div className="overflow-auto max-h-[500px]">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="bg-dark-800/95 backdrop-blur-sm">
              {selectable && (
                <th className="w-12 px-4 py-3 text-left border-b border-dark-600">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isIndeterminate;
                    }}
                    onChange={toggleAll}
                    className="w-4 h-4 accent-primary-500 rounded cursor-pointer"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "px-4 py-3 font-semibold text-dark-100 border-b border-dark-600 whitespace-nowrap",
                    col.align === "center" && "text-center",
                    col.align === "right" && "text-right"
                  )}
                  style={{ width: col.width }}
                >
                  {col.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dataSource.map((row, index) => {
              const key = getRowKey(row, index);
              const isSelected = selected.includes(key);
              const extraClass = rowClassName ? rowClassName(row, index) : undefined;
              const rowBg =
                index % 2 === 0
                  ? "bg-dark-700 hover:bg-dark-600/70"
                  : "bg-dark-800 hover:bg-dark-600/70";

              return (
                <tr
                  key={key}
                  className={cn(
                    rowBg,
                    "transition-colors duration-150",
                    isSelected && "!bg-primary-500/15",
                    extraClass
                  )}
                >
                  {selectable && (
                    <td className="px-4 py-3 border-b border-dark-600/50">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRow(key)}
                        className="w-4 h-4 accent-primary-500 rounded cursor-pointer"
                      />
                    </td>
                  )}
                  {columns.map((col) => {
                    const value = (row as Record<string, unknown>)[col.key];
                    return (
                      <td
                        key={col.key}
                        className={cn(
                          "px-4 py-3 text-dark-50 border-b border-dark-600/50",
                          col.align === "center" && "text-center",
                          col.align === "right" && "text-right"
                        )}
                      >
                        {col.render ? col.render(row) : (value as ReactNode)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
