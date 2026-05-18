type AuthWorkflowPreviewNode = {
  kind: string;
  label: string;
  x: number;
  y: number;
};

type AuthWorkflowPreviewProps = { nodes: AuthWorkflowPreviewNode[] };

export function AuthWorkflowPreview({ nodes }: AuthWorkflowPreviewProps) {
  const width = 600;
  const height = 280;
  const nodeWidth = 150;
  const nodeHeight = 68;

  const positioned = nodes.map((node) => ({
    ...node,
    cx: (node.x / 100) * width,
    cy: (node.y / 100) * height,
  }));

  const [sourceTop, sourceBottom, merge, result] = positioned;

  return (
    <div className="mt-8 w-full">
      <div className="relative mx-auto aspect-[15/7] w-full max-w-2xl min-w-0">
        <svg className="h-full w-full" viewBox={`0 0 ${width} ${height}`} fill="none">
          <defs>
            <marker
              id="auth-flow-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="6.5"
              refY="4"
              orient="auto"
            >
              <path d="M0,0 L8,4 L0,8 Z" fill="oklch(0.72 0.18 155)" />
            </marker>
          </defs>

          {sourceTop && merge ? (
            <path
              d={`M ${sourceTop.cx + nodeWidth / 2} ${sourceTop.cy}
                C ${sourceTop.cx + 86} ${sourceTop.cy}
                ${merge.cx - 86} ${merge.cy}
                ${merge.cx - nodeWidth / 2} ${merge.cy}`}
              stroke="oklch(0.7 0.18 265)"
              strokeWidth="2"
              strokeDasharray="6 6"
              className="animate-dash"
            />
          ) : null}

          {sourceBottom && merge ? (
            <path
              d={`M ${sourceBottom.cx + nodeWidth / 2} ${sourceBottom.cy}
                C ${sourceBottom.cx + 86} ${sourceBottom.cy}
                ${merge.cx - 86} ${merge.cy}
                ${merge.cx - nodeWidth / 2} ${merge.cy}`}
              stroke="oklch(0.7 0.2 295)"
              strokeWidth="2"
              strokeDasharray="6 6"
              className="animate-dash"
            />
          ) : null}

          {merge && result ? (
            <path
              d={`M ${merge.cx + nodeWidth / 2} ${merge.cy}
                C ${merge.cx + 78} ${merge.cy}
                ${result.cx - 78} ${result.cy}
                ${result.cx - nodeWidth / 2} ${result.cy}`}
              stroke="oklch(0.72 0.18 155)"
              strokeWidth="2"
              strokeDasharray="6 6"
              className="animate-dash"
              markerEnd="url(#auth-flow-arrow)"
            />
          ) : null}

          {positioned.map((node) => {
            const nodeX = node.cx - nodeWidth / 2;
            const nodeY = node.cy - nodeHeight / 2;
            return (
              <g key={`${node.kind}-${node.label}`}>
                <rect
                  x={nodeX}
                  y={nodeY}
                  width={nodeWidth}
                  height={nodeHeight}
                  rx="10"
                  fill="oklch(0.22 0.035 270)"
                  stroke="oklch(1 0 0 / 0.08)"
                />
                <text
                  x={node.cx}
                  y={nodeY + 18}
                  textAnchor="middle"
                  fill="oklch(0.68 0.02 260)"
                  fontSize="10"
                  style={{ letterSpacing: "0.08em" }}
                >
                  {node.kind.toUpperCase()}
                </text>
                <text
                  x={node.cx}
                  y={nodeY + 42}
                  textAnchor="middle"
                  fill="oklch(0.97 0.01 250)"
                  fontSize="14"
                  fontWeight="600"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
