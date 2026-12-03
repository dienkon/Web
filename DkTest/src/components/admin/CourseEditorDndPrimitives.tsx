import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";

interface SortableWrapperProps {
  id: string;
  data?: Record<string, any>;
  className?: string;
  children: (dragHandleProps: {
    attributes: Record<string, any>;
    listeners: Record<string, any> | undefined;
    isDragging: boolean;
    isOver: boolean;
  }) => React.ReactNode;
}

export function SortableDndItem({ id, data, className = "", children }: SortableWrapperProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id, data });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 40 : undefined,
    opacity: isDragging ? 0.65 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className={className}>
      {children({ attributes, listeners, isDragging, isOver })}
    </div>
  );
}

export function DragHandleButton({
  attributes,
  listeners,
  title = "Kéo để sắp xếp vị trí",
  className = "",
}: {
  attributes: Record<string, any>;
  listeners: Record<string, any> | undefined;
  title?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      {...attributes}
      {...listeners}
      onClick={(e) => e.stopPropagation()}
      title={title}
      aria-label={title}
      className={`p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-grab active:cursor-grabbing touch-none shrink-0 ${className}`}
    >
      <GripVertical className="w-3.5 h-3.5" />
    </button>
  );
}
