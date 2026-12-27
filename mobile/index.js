import { registerRootComponent } from 'expo';
import App from './App';
import { registerBackgroundMessageHandler } from './src/services/notifications';

registerBackgroundMessageHandler();

registerRootComponent(App);
