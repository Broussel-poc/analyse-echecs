import { useEffect, useState } from 'react';
import { Nav, useSettings } from './components/ui';
import { Parties } from './screens/Parties';
import { Partie } from './screens/Partie';
import { Ouvertures, PartiesOuverture } from './screens/Ouvertures';
import { Progression } from './screens/Progression';
import { Accueil, Reglages } from './screens/Reglages';
import type { Color } from './lib/types';

function useHash() {
  const [h, setH] = useState(location.hash || '#/parties');
  useEffect(() => {
    const f = () => setH(location.hash || '#/parties');
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return h;
}

let lastList = '#/parties';

export function App() {
  const settings = useSettings();
  const hash = useHash();
  const [color, setColor] = useState<Color>('white');
  const parts = hash.slice(2).split('/');
  const route = parts[0];
  useEffect(() => {
    document.querySelector('.main')?.scrollTo(0, 0);
  }, [hash]);

  if (!settings) return <div className="app" />;
  if (!settings.username) return <div className="app"><Accueil /></div>;

  let screen;
  let tab = route;
  if (route === 'partie') {
    screen = <Partie key={parts[1]} id={decodeURIComponent(parts[1] ?? '')} back={lastList} />;
    tab = lastList.startsWith('#/ouverture') ? 'ouvertures' : 'parties';
  } else if (route === 'ouverture') {
    lastList = hash;
    screen = <PartiesOuverture color={parts[1] === 'black' ? 'black' : 'white'} name={decodeURIComponent(parts[2] ?? '')} />;
    tab = 'ouvertures';
  } else if (route === 'ouvertures') screen = <Ouvertures color={color} setColor={setColor} />;
  else if (route === 'progression') screen = <Progression />;
  else if (route === 'reglages') screen = <Reglages />;
  else {
    lastList = '#/parties';
    screen = <Parties />;
    tab = 'parties';
  }
  return (
    <div className="app">
      {screen}
      {route !== 'partie' && <Nav active={tab} />}
    </div>
  );
}
