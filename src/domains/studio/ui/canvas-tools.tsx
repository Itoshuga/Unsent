import { Hand, Minus, MousePointer2, Plus, Scan } from "lucide-react";
import { Panel, useReactFlow, useViewport } from "@xyflow/react";
import type { Locale } from "@/i18n/locales";
import { say, studioCopy } from "./copy";

export type CanvasTool = "select" | "pan";
export function CanvasTools({
  locale,
  tool,
  onTool,
  hasBlocks,
}: {
  locale: Locale;
  tool: CanvasTool;
  onTool: (tool: CanvasTool) => void;
  hasBlocks: boolean;
}) {
  const flow = useReactFlow();
  const { zoom } = useViewport();
  const t = studioCopy(locale);
  const select = say(locale, "Sélectionner les blocs", "Select blocks");
  const pan = say(locale, "Déplacer le canvas", "Pan canvas");
  const reset = say(locale, "Rétablir le zoom à 100 %", "Reset zoom to 100%");
  return (
    <Panel position="bottom-left" className="canvas-tools nodrag nopan nowheel">
      <div role="group" aria-label={t.tools} className="canvas-tools-group">
        <button
          type="button"
          title={select}
          aria-label={select}
          aria-pressed={tool === "select"}
          onClick={() => onTool("select")}
        >
          <MousePointer2 size={16} />
        </button>
        <button
          type="button"
          title={pan}
          aria-label={pan}
          aria-pressed={tool === "pan"}
          onClick={() => onTool("pan")}
        >
          <Hand size={16} />
        </button>
      </div>
      <div className="canvas-tools-group">
        <button
          type="button"
          aria-label={t.zoomOut}
          title={t.zoomOut}
          disabled={zoom <= 0.075}
          onClick={() => void flow.zoomOut()}
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          className="canvas-zoom-level"
          aria-label={reset}
          title={reset}
          onClick={() => void flow.zoomTo(1)}
        >
          {Math.round(zoom * 100)} %
        </button>
        <button
          type="button"
          aria-label={t.zoomIn}
          title={t.zoomIn}
          disabled={zoom >= 4}
          onClick={() => void flow.zoomIn()}
        >
          <Plus size={16} />
        </button>
      </div>
      <div className="canvas-tools-group">
        <button
          type="button"
          title={t.fit}
          aria-label={t.fit}
          disabled={!hasBlocks}
          onClick={() => void flow.fitView({ padding: "12%", maxZoom: 1 })}
        >
          <Scan size={16} />
        </button>
      </div>
    </Panel>
  );
}
