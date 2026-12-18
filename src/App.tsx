import React from 'react';
import { AppProvider } from './context/AppContext';
import { DeviceWrapper } from './components/layout/DeviceWrapper';
import { ModalContainer } from './components/modals/ModalContainer';
import { Toast } from './components/common/Toast';
import { Celebration } from './components/common/Celebration';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <DeviceWrapper />
      <ModalContainer />
      <Toast />
      <Celebration />
    </AppProvider>
  );
};

export default App;

