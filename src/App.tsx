import React from 'react';
import { MuseumScene } from './components/scene/MuseumScene';
import { CuratorModal } from './components/ui/CuratorModal';
import { ExhibitModal } from './components/ui/ExhibitModal';
import { HUD } from './components/ui/HUD';
import { MinimapModal } from './components/ui/MinimapModal';
import { MobileControls } from './components/ui/MobileControls';
import { WelcomeScreen } from './components/ui/WelcomeScreen';
import { MuseumProvider } from './state/MuseumContext';

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#0e0c0a] p-6 text-center text-[#f5efe6]">
          <div className="max-w-md rounded-2xl border border-[#d8b26e]/30 bg-[#18130f] p-7">
            <h1 className="font-serif-display text-2xl text-[#f3cf88] mb-2">
              3D Renderer Interrupted
            </h1>
            <p className="text-sm text-[#cbbba8] mb-4">{this.state.error.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="rounded-full bg-[#d8b26e] px-5 py-2 text-xs font-semibold text-[#1a130d] cursor-pointer"
            >
              Reload Museum
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  return (
    <SceneErrorBoundary>
      <MuseumProvider>
        <main className="relative w-screen h-screen overflow-hidden bg-[#0e0c0a]">
          <MuseumScene />
          <WelcomeScreen />
          <HUD />
          <MobileControls />
          <ExhibitModal />
          <CuratorModal />
          <MinimapModal />
        </main>
      </MuseumProvider>
    </SceneErrorBoundary>
  );
};

export default App;

