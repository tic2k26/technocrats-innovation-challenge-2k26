import {AppRegistry} from 'react-native';
import App from './App';
import {name as appName} from './app.json';
import VoiceActivationHeadlessTask from './src/tasks/VoiceActivationHeadlessTask';

AppRegistry.registerComponent(appName, () => App);
<<<<<<< HEAD
AppRegistry.registerHeadlessTask('VoiceActivationHeadlessTask', () => VoiceActivationHeadlessTask);
=======
AppRegistry.registerHeadlessTask('VoiceActivationHeadlessTask', () => require('./src/tasks/VoiceActivationHeadlessTask'));
>>>>>>> 65f326e9f7b3fb61523ce861b280b819d57adb46
