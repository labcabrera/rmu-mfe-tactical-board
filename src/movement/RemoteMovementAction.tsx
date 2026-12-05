import { Component, lazy, Suspense, type ReactNode } from 'react';
import { LoadingState } from '@labcabrera-rmu/rmu-react-shared-lib';

// The movement form of the combat dashboard, loaded from rmu-mfe-tactical (workspace spec 106, decision 7).
const TacticalMovementAction = lazy(() => import('tactical/MovementAction'));

/** The remote can be missing (not deployed, network): the board keeps working and shows `fallback`. */
class RemoteBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[tactical-board] The movement form of rmu-mfe-tactical could not be loaded', error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const RemoteMovementAction = ({
  gameId,
  actionId,
  fallback,
  onResolved,
  onDeleted,
}: {
  gameId: string;
  actionId: string;
  fallback: ReactNode;
  onResolved(action: { id: string; movement: { calculated: { distance: number } | null } | null }): void;
  onDeleted(): void;
}) => (
  <RemoteBoundary fallback={fallback}>
    <Suspense fallback={<LoadingState />}>
      <TacticalMovementAction gameId={gameId} actionId={actionId} onResolved={onResolved} onDeleted={onDeleted} />
    </Suspense>
  </RemoteBoundary>
);

export default RemoteMovementAction;
