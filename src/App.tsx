import React from 'react';
import { AppProvider } from './context/AppContext';
import { DeviceWrapper } from './components/layout/DeviceWrapper';
import { ModalContainer } from './components/modals/ModalContainer';
import { Toast } from './components/common/Toast';
import { GoogleChromeBridge } from './components/auth/GoogleChromeBridge';

export const App: React.FC = () => {
  const bridgeStateId =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('google_auth_bridge')
      : null;

  if (bridgeStateId) {
    return <GoogleChromeBridge stateId={bridgeStateId} />;
  }

  return (
    <AppProvider>
      <DeviceWrapper />
      <ModalContainer />
      <Toast />
    </AppProvider>
  );
};

export default App;

