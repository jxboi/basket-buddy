import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ANIMALS, ANIMAL_IDS, type AnimalId } from './data';
import { Animal } from './art/Animal';
import { Jar } from './screens/Jar';
import { hop } from './motion';
import './styles.css';
import './jarIdeas.css';

const ownership = new URLSearchParams(location.search).has('ownership');
const ideas = ownership ? ['Ownership labels', 'Check and lock', 'Grouped slips'] : ['Prize slips', 'All six', 'Spotlight'];
const nameOf = (id: AnimalId) => id.charAt(0).toUpperCase() + id.slice(1);

function Preview({ idea, start }: { idea: number; start: number }) {
  const [balance, setBalance] = useState(start);
  const [owned, setOwned] = useState<AnimalId[]>(ownership ? ['dog', 'cat'] : ['dog']);
  const [wearing, setWearing] = useState<AnimalId>('dog');
  const [selected, select] = useState<AnimalId>('cat');
  const [home, showHome] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const price = ANIMALS[selected];
  const missing = price - balance;
  const line = useRef<HTMLDivElement>(null);

  function wear(id: AnimalId) {
    setWearing(id);
    dialog.current?.close();
    const target = line.current?.querySelector('[data-animal="'+id+'"] .preview-art svg');
    if (target) hop(target, 8);
  }

  function pick(id: AnimalId) {
    select(id);
    if (owned.includes(id)) wear(id);
    else dialog.current?.showModal();
  }

  function unlock() {
    if (missing > 0 || owned.includes(selected)) return;
    setBalance(balance - price);
    setOwned([...owned, selected]);
    wear(selected);
  }

  function animal(id: AnimalId) {
    const mine = owned.includes(id);
    const active = wearing === id;
    const short = !mine && balance < ANIMALS[id];
    const status = active ? 'In use' : mine ? 'Use' : ANIMALS[id]+' coins';
    const label = ownership && idea === 0 && mine && !active ? 'Owned' : status;
    return <button key={id} data-animal={id} aria-label={nameOf(id)+', '+(mine && !active && ownership ? 'Owned' : status)+(ownership && !mine ? (short ? ', locked, not enough coins' : ', locked') : '')}
      className={active ? 'chosen' : ''} data-owned={mine} onClick={() => pick(id)}>
      <div className={ownership && short ? 'preview-art short' : 'preview-art'}><Animal id={id} still /></div>
      {ownership && idea === 1 && <i className={mine ? 'mark owned' : 'mark'} aria-hidden="true">
        {mine ? '✓' : <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3.5" y="7" width="9" height="7" rx="1.4"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>}
      </i>}
      <span>{label}</span>
    </button>;
  }

  function step(offset: number) {
    const index = ANIMAL_IDS.indexOf(selected);
    select(ANIMAL_IDS[(index + offset + ANIMAL_IDS.length) % ANIMAL_IDS.length]!);
  }

  return <section className={'demo layout'+idea+(ownership ? ' ownership' : '')}>
    <h2><b>{'ABC'[idea]}</b>{ideas[idea]}</h2>
    <div className="case">
      <div className="scene">
        {home ? <div className="preview-home">
          <Animal id={wearing} still />
          <h2>{nameOf(wearing)} is in use</h2>
          <button className="action" onClick={() => showHome(false)}>Back to my jar</button>
        </div> : <>
          <header>
            <button aria-label="See my animal" onClick={() => showHome(true)}>
              <svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
            <h1 aria-live="polite">{balance} {balance === 1 ? 'coin' : 'coins'}</h1>
          </header>
          <div className="prizes" ref={line}>
            {ownership ? <div className="slips">{idea === 2 ?
              <>{[true, false].map(mine => <div key={String(mine)} className="slip-group">
                <b>{mine ? 'Your animals' : 'To unlock'}</b>
                <div>{ANIMAL_IDS.filter(id => owned.includes(id) === mine).map(animal)}</div>
              </div>)}</> : ANIMAL_IDS.map(animal)}</div> : idea === 0 && <div className="slips">{ANIMAL_IDS.map(animal)}</div>}
            {!ownership && idea === 1 && <div className="collection">{ANIMAL_IDS.map(animal)}</div>}
            {!ownership && idea === 2 && <div className="spotlight">
              <button aria-label="Previous animal" onClick={() => step(-1)}>‹</button>
              {animal(selected)}
              <button aria-label="Next animal" onClick={() => step(1)}>›</button>
              <div className="progress">
                {missing > 0 && !owned.includes(selected) ?
                  <><progress value={balance} max={price}/>{missing} more coins to go</> :
                  <button className="action" onClick={() => pick(selected)}>
                    {wearing === selected ? 'In use' : owned.includes(selected) ? 'Use '+nameOf(selected) : 'Unlock '+nameOf(selected)}
                  </button>}
              </div>
            </div>}
          </div>
          <Jar total={balance} />
        </>}
        <dialog ref={dialog} aria-label={'Unlock '+nameOf(selected)} onClick={event => {
          if (event.target === dialog.current) dialog.current.close();
        }}>
          <div className="confirm">
            <Animal id={selected} still />
            <h2>{nameOf(selected)}</h2>
            {missing > 0 ? <p>{missing} more coins to go</p> :
              <button className="action" onClick={unlock}>Unlock for {price} coins</button>}
            <button onClick={() => dialog.current?.close()}>{missing > 0 ? 'Got it' : 'Maybe later'}</button>
          </div>
        </dialog>
      </div>
    </div>
  </section>;
}

function Gallery() {
  const [active, setActive] = useState(Math.max(0, ['#a','#b','#c'].indexOf(location.hash)));
  const [start, setStart] = useState(ownership ? 100 : 39);
  const [round, reset] = useState(0);
  return <>
    <div className="toolbar">
      <h1>{ownership ? 'Which animals are mine?' : 'Animal rewards'}</h1>
      <span>Try with</span>
      {(ownership ? [39,100,300] : [39,120,300]).map(amount => <button key={amount} aria-pressed={amount === start}
        onClick={() => {setStart(amount); reset(round+1)}}>{amount} coins</button>)}
      <button onClick={() => reset(round+1)}>Reset</button>
    </div>
    <nav>{ideas.map((title,i) => <button key={title} aria-pressed={i===active}
      onClick={() => setActive(i)}>{'ABC'[i]} · {title}</button>)}</nav>
    <main data-active={active} key={round}>
      {ideas.map((title,i) => <Preview key={title} idea={i} start={start}/>)}
    </main>
  </>;
}

createRoot(document.getElementById('ideas')!).render(<Gallery/>);
