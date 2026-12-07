import { Component, lazy, Suspense, type ComponentProps, type ReactNode } from 'react';

// The combat of the dashboard, loaded from rmu-mfe-tactical (workspace spec 107).
const TacticalBoardCombat = lazy(() => import('tactical/BoardCombat'));

/** The remote can be missing (not deployed, network): the board keeps showing the layout and says so. */
class RemoteBoundary extends Component<{ onFailed(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[tactical-board] The combat of rmu-mfe-tactical could not be loaded', error);
    this.props.onFailed();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const RemoteBoardCombat = ({
  onFailed,
  ...props
}: ComponentProps<typeof TacticalBoardCombat> & { onFailed(): void }) => (
  <RemoteBoundary onFailed={onFailed}>
    <Suspense fallback={null}>
      <TacticalBoardCombat {...props} />
    </Suspense>
  </RemoteBoundary>
);

export default RemoteBoardCombat;
