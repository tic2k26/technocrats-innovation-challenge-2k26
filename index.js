import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
import VoiceActivationHeadlessTask from './src/tasks/VoiceActivationHeadlessTask';

AppRegistry.registerComponent(appName, () => App);
AppRegistry.registerHeadlessTask('VoiceActivationHeadlessTask', () => VoiceActivationHeadlessTask);
