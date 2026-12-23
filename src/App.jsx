import { useEffect, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { challenges } from './challenges.js';
import ChallengeList from './components/ChallengeList.jsx';
import Editor from './components/Editor.jsx';

function App() {
  const [selectedId, setSelectedId] = useState(() => decodeURIComponent(window.location.hash.slice(1)));

  useEffect(() => {
    const onHashChange = () => setSelectedId(decodeURIComponent(window.location.hash.slice(1)));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const challenge = challenges.find((item) => item.id === selectedId);

  function navigate(id) {
    window.location.hash = id ? encodeURIComponent(id) : '';
    setSelectedId(id);
  }

  return challenge
    ? <ReactFlowProvider><Editor key={challenge.id} challenge={challenge} onBack={() => navigate('')} /></ReactFlowProvider>
    : <ChallengeList onSelect={navigate} />;
}

export default App;
