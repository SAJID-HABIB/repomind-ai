
import { Handle, Position } from "@xyflow/react";

function FileGraphNode({ data, selected }) {
  const { isConnected, isDimmed, impactMode, impactType, impactColor } = data;

  const impactLabels = {
    changed: "Changed File",
    direct: "Direct Impact",
    indirect: "Indirect Impact",
  };

  return (
    <div
      className={`w-[230px] rounded-xl border bg-slate-900 px-4 py-3 shadow-lg transition-all duration-200 ${
        impactMode
          ? selected
            ? "ring-2 ring-white/20"
            : isDimmed
              ? "opacity-30"
              : "hover:brightness-125"
          : selected
            ? "border-blue-400 ring-2 ring-blue-500/30 shadow-blue-500/20"
            : isConnected
              ? "border-teal-400 ring-1 ring-teal-500/20"
              : isDimmed
                ? "border-slate-800 opacity-30"
                : "border-slate-700 hover:border-blue-500"
      }`}
      style={
        impactMode
          ? { borderColor: impactColor || "#0d9488" }
          : undefined
      }
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900"
        style={{
          backgroundColor: impactMode ? impactColor : "#60a5fa",
        }}
      />

      <div className="mb-2 flex items-center gap-2">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
          style={
            impactMode
              ? {
                  backgroundColor: `${impactColor || "#0d9488"}25`,
                  color: impactColor || "#0d9488",
                }
              : undefined
          }
          {...(!impactMode && {
            className:
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-sm font-bold text-blue-300",
          })}
        >
          {data.extension}
        </div>

        <div className="min-w-0">
          <p className="break-words text-sm font-semibold text-slate-100">
            {data.label}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            {data.language || "Source file"}
          </p>
        </div>
      </div>

      {impactMode && (
        <div
          className="mb-2 inline-flex rounded-md px-2 py-1 text-[10px] font-semibold"
          style={{
            backgroundColor: `${impactColor || "#0d9488"}20`,
            color: impactColor || "#0d9488",
          }}
        >
          {impactLabels[impactType] || "Affected File"}
        </div>
      )}

      <div
        className="truncate border-t border-slate-800 pt-2 text-xs text-slate-400"
        title={data.path}
      >
        {data.path}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-2 !border-slate-900"
        style={{
          backgroundColor: impactMode ? impactColor : "#60a5fa",
        }}
      />
    </div>
  );
}

export default FileGraphNode;
