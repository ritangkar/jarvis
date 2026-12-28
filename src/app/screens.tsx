// Which screen shows for which address.
import { Shell } from './shell';
import { route } from './router';
import { TestPage } from '../areas/system/test-page';
export function Screens() {
  void route.value; return <Shell nav={{ rail: [['', 'Test page', 'flask-conical']], end: [], tabs: [] }}><TestPage /></Shell>;
}
