import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BasketPart, drawingOf, Grocery } from '../art/Grocery';
import { GAMES, type GameId, type PictureId } from '../data';
import { CATCH_ART, catchGame } from '../games/catch';
import { CHOP_ART, CHOP_FOOD, chopGame } from '../games/chop';
import { DURIANS_ART, duriansGame } from '../games/durians';
import { INK, runGame, type Card, type Sprite, type SpriteId } from '../games/stage';
import { TOWER_ART, towerGame } from '../games/tower';
import { isAt, returnTo } from '../router';
import { getState, keepScore, update } from '../store';
import { BackArrow, Screen } from './Screen';

const PLAY = {
  catch: { make: catchGame, art: CATCH_ART },
  tower: { make: towerGame, art: TOWER_ART },
  chop: { make: chopGame, art: CHOP_ART },
  durians: { make: duriansGame, art: DURIANS_ART },
};

/** A grocery with some room around it, because a few reach past their sheet. */
const SHEET = [-10, -14, 140, 166] as const;
const BASKETS = [['basket back', 'back'], ['basket front', 'front'], ['basket hurt', 'hurt']] as const;

/** The drawings of the app, out of sight, for the game to take its pictures from. */
const Drawings = ({ id }: { id: GameId }) => (
  <div hidden>
    {PLAY[id].art.map(art => <svg key={art} data-sprite={art} viewBox={SHEET.join(' ')} fill="none">{drawingOf(art)}</svg>)}
    {id === 'chop' && CHOP_FOOD.map(art => <svg key={art} data-sprite={`cut ${art}`} viewBox={SHEET.join(' ')} fill="none">{drawingOf(art)}</svg>)}
    {id === 'catch' && BASKETS.map(([name, part]) => <svg key={name} data-sprite={name} viewBox="0 80 340 350" fill="none"><BasketPart part={part} /></svg>)}
    <svg data-sprite="hand" viewBox="0 4 90 112" fill="none">
      <path d="M34 12Q42 12 42 21V50L66 54Q80 57 78 72L74 92Q71 108 54 108H42Q32 108 26 99L10 73Q7 65 14 62Q20 60 26 67V21Q26 12 34 12Z" fill="#fff" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    </svg>
  </div>
);

async function pictureOf(svg: SVGSVGElement): Promise<[SpriteId, Sprite]> {
  const [x, y, w, h] = svg.getAttribute('viewBox')!.split(' ').map(Number) as [number, number, number, number];
  const sharp = 3;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  // A cut grocery is food, so the pieces have no face
  if (svg.dataset.sprite!.startsWith('cut ')) copy.querySelector('[data-face]')?.remove();
  copy.setAttribute('width', String(w * sharp));
  copy.setAttribute('height', String(h * sharp));
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  const picture = document.createElement('canvas');
  picture.width = w * sharp;
  picture.height = h * sharp;
  picture.getContext('2d')!.drawImage(image, 0, 0);
  return [svg.dataset.sprite as SpriteId, { picture, x, y, w, h }];
}

interface End {
  score: number;
  best: number;
  record: boolean;
  art: PictureId;
  card?: Card;
}

export function Game({ id }: { id: GameId }) {
  const page = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<ReturnType<typeof runGame>>(undefined);
  const [title, setTitle] = useState(id === 'durians' ? '' : '0');
  const [ink, setInk] = useState(INK);
  const [end, setEnd] = useState<End | null>(null);

  useEffect(() => {
    let gone = false;
    let later = 0;
    const drawings = [...page.current!.querySelectorAll<SVGSVGElement>('[data-sprite]')];
    Promise.all(drawings.map(pictureOf)).then(sprites => {
      if (gone) return;
      run.current = runGame(canvas.current!, new Map(sprites), PLAY[id].make, getState().games[id] ?? 0, {
        // A cleared level stays cleared, also when the shopper leaves halfway
        onScore: score => id === 'durians' && update(s => keepScore(s, id, score)),
        onTitle: setTitle,
        onInk: setInk,
        onEnd(score, art, after, card) {
          const before = getState().games[id] ?? 0;
          update(s => keepScore(s, id, score));
          // A moment to see what happened
          later = window.setTimeout(() => setEnd({ score, art, card, best: Math.max(before, score), record: before > 0 && score > before }), 800 + after * 1000);
        },
      });
    });
    return () => {
      gone = true;
      clearTimeout(later);
      run.current?.stop();
      run.current = undefined;
    };
  }, [id]);

  return (
    <div ref={page} style={{ color: ink }}>
      <Screen name="game" label={GAMES[id].name}>
        <canvas ref={canvas} aria-hidden="true" />
        <BackArrow home="jar" />
        <h1 className="count"><span className="spoken">{GAMES[id].name}, </span>{title}</h1>
        <Drawings id={id} />
      </Screen>
      {end && <EndCard id={id} {...end} again={() => {
        setEnd(null);
        run.current?.again();
      }} />}
    </div>
  );
}

function EndCard({ id, score, best, record, art, card: words, again }: End & { id: GameId; again(): void }) {
  const card = useRef<HTMLDialogElement>(null);
  const openedAt = useRef(performance.now());
  useLayoutEffect(() => {
    const box = card.current;
    box?.showModal();
    return () => box?.close();
  }, []);
  const done = () => {
    if (!isAt(`game/${id}`)) return;
    card.current?.close();
    returnTo('jar');
  };
  /** A tap that was still meant for the game does nothing here. */
  const sure = (act: () => void) => (e: { detail: number }) => void ((!e.detail || performance.now() - openedAt.current > 400) && act());
  return (
    <dialog ref={card} className="reward-dialog" aria-label={GAMES[id].name} onCancel={e => {
      e.preventDefault();
      done();
    }}>
      <div className="reward-confirm game-end">
        <Grocery id={art} />
        <h2 className={words && 'in-words'}>{words?.head ?? score}</h2>
        <p>{words ? words.line : record ? 'Your best yet!' : `Best ${best}`}</p>
        <button type="button" className="reward-unlock" autoFocus onClick={sure(again)}>{words?.again ?? 'Play again'}</button>
        <button type="button" onClick={sure(done)}>Done</button>
      </div>
    </dialog>
  );
}
