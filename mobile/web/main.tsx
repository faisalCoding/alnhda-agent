/**
 * The browser entry: the same App the phone runs, rendered by react-native-web.
 */
import { AppRegistry } from 'react-native';
import App from '../App';
import './web.css';

document.documentElement.dir = 'rtl';
document.documentElement.lang = 'ar';

AppRegistry.registerComponent('AlnhdaAgent', () => App);
AppRegistry.runApplication('AlnhdaAgent', { rootTag: document.getElementById('app') as never });
