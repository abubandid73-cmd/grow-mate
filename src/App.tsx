import React from 'react';
import { AppProvider } from './context/AppContext';
import { DeviceWrapper } from './components/layout/DeviceWrapper';
import { ModalContainer } from './components/modals/ModalContainer';
import { Toast } from './components/common/Toast';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <DeviceWrapper />
      <ModalContainer />
      <Toast />
    </AppProvider>
  );
};

export default App;
