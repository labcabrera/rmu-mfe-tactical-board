import { useEffect, useRef } from 'react';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { Box } from '@mui/material';
import { combatActionInfo } from '@labcabrera-rmu/rmu-react-shared-lib';

/** The icon of a token whose actor has declared no action. */
export const alertIcon = 'alert';

/** The shape an SVG icon draws, as one path in its 24 by 24 box. */
function shapeOf(svg: SVGSVGElement): Path2D {
  const shape = new Path2D();
  for (const element of svg.querySelectorAll('path, circle')) {
    if (element.tagName.toLowerCase() === 'circle') {
      const [x, y, radius] = ['cx', 'cy', 'r'].map((name) => Number(element.getAttribute(name) ?? 0));
      const circle = new Path2D();
      circle.arc(x, y, radius, 0, Math.PI * 2);
      shape.addPath(circle);
    } else {
      const d = element.getAttribute('d');
      if (d) shape.addPath(new Path2D(d));
    }
  }
  return shape;
}

interface Props {
  /** The action types whose icon is needed. */
  actionTypes: string[];
  onShapes(shapes: ReadonlyMap<string, Path2D>): void;
}

/**
 * Reads the shapes of the action icons so the map, a canvas, can draw them (workspace spec 114). The icons are the ones
 * of the action bar and of the timeline (`combatActionInfo`), rendered out of sight once and read from their SVG: the
 * board keeps no copy of them.
 */
const ActionIconShapes = ({ actionTypes, onShapes }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const key = [...new Set(actionTypes)].sort().join('|');

  useEffect(() => {
    const shapes = new Map<string, Path2D>();
    for (const svg of ref.current?.querySelectorAll<SVGSVGElement>('[data-icon] svg') ?? []) {
      const name = svg.closest<HTMLElement>('[data-icon]')?.dataset.icon;
      if (name) shapes.set(name, shapeOf(svg));
    }
    onShapes(shapes);
    // The icons only change with the action types.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <Box ref={ref} aria-hidden sx={{ display: 'none' }}>
      <span data-icon={alertIcon}>
        <WarningAmberIcon />
      </span>
      {key
        .split('|')
        .filter(Boolean)
        .map((actionType) => (
          <span key={actionType} data-icon={actionType}>
            {combatActionInfo(actionType).icon()}
          </span>
        ))}
    </Box>
  );
};

export default ActionIconShapes;
