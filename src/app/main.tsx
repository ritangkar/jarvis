import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource/instrument-serif/400-italic.css';
import '../design/tokens.css';
import '../design/base.css';
import { render } from 'preact';
import { boot, deviceKind, phase } from './boot';
import { Framed, Locked, Refused, SignIn, WhichDevice } from './system';
import { startRouter } from './router';
import { startTheme } from './theme';
import { startUpdates } from './update';
import { Loading } from '../design/ui';
import { Screens } from './screens';

function App() {
  switch (phase.value) {
    case 'framed': return <Framed />;
    case 'signIn': return <SignIn />;
    case 'locked': return <Locked />;
    case 'refused': return <Refused />;
    case 'ready': return deviceKind.value ? <Screens /> : <WhichDevice />;
    default: return <main class="solo"><div><h1 class="vh">Opening Jarvis</h1><Loading rows={2} /></div></main>;
  }
}
startTheme(); render(<App />, document.getElementById('app')!);
void boot().then(() => { startRouter(); void startUpdates(); });
