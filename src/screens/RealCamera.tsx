import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AlbumIcon, CrossIcon } from '../art/Icons';
import { forgetPhoto, photo, shrink, shrinkFile } from '../reading';
import { calm } from '../motion';
import { back, go, isAt } from '../router';
import { update, useApp } from '../store';
import { SAY } from './Camera';
import { Screen } from './Screen';

/** Room around it on the screen is in the photo too, so a receipt that fits the corners is always whole. */
const WANTED: MediaStreamConstraints = { video: { facingMode: 'environment', width: { ideal: 2560 }, height: { ideal: 1440 } } };

/** What the server takes. Named one by one, an iPhone turns its own HEIC photos into JPEG. */
const PHOTOS = 'image/jpeg,image/png,image/webp';

/** The last try found no camera, or was refused. Remembered for a bad photo, which shows before the camera is asked again. */
let noCamera = false;

type View = 'starting' | 'live' | 'none';

/** The phone's camera, for testers, with the photo album beside the round button. Without a camera, the round button itself opens the album. */
export function RealCamera() {
  const { told } = useApp();
  const [telling, setTelling] = useState(!told);
  const shutter = useRef<HTMLButtonElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => void (open.current = false);
  }, []);
  const [view, setView] = useState<View>('starting');
  // The last photo, when it was a bad one
  const [bad, setBad] = useState(photo.bad);
  // Then the round button is the album
  const [album] = useState(() => noCamera && photo.bad !== null);
  const onlyAlbum = bad ? album : view === 'none';
  const [taken] = useState(photo.bad && photo.taken);
  const [picture, setPicture] = useState('');
  useEffect(() => {
    if (!taken) return;
    // Seen here once. Whoever leaves and comes back starts with a fresh view.
    forgetPhoto();
    const url = URL.createObjectURL(taken);
    setPicture(url);
    return () => URL.revokeObjectURL(url);
  }, []);

  // On only while this screen shows it, and never before the shopper knows what happens to a photo
  const on = told === true && !bad;
  useEffect(() => {
    if (!on) return;
    let left = false;
    let stream: MediaStream | undefined;
    let latest = 0;
    const stop = () => stream?.getTracks().forEach(track => track.stop());
    const start = async () => {
      stop();
      const turn = ++latest;
      try {
        const next = await navigator.mediaDevices.getUserMedia(WANTED);
        // Started once more in the meantime
        if (turn !== latest) return next.getTracks().forEach(track => track.stop());
        stream = next;
        if (left || document.hidden) return stop();
        const el = video.current!;
        el.srcObject = next;
        await el.play();
        noCamera = false;
        if (!left) setView('live');
      } catch {
        if (turn !== latest) return;
        stop();
        if (left) return;
        noCamera = true;
        setView('none');
      }
    };
    // A phone may take the camera away while another app is open
    const see = () => {
      if (document.hidden) stop();
      else {
        setView('starting');
        start();
      }
    };
    // So may the album, which can take a photo too
    const closed = () => {
      const track = stream?.getTracks()[0];
      if (track && (track.readyState === 'ended' || track.muted || video.current!.paused)) see();
    };
    const album = picker.current!;
    start();
    album.addEventListener('cancel', closed);
    document.addEventListener('visibilitychange', see);
    return () => {
      left = true;
      album.removeEventListener('cancel', closed);
      document.removeEventListener('visibilitychange', see);
      stop();
    };
  }, [on]);

  const send = async (take: () => Promise<Blob>) => {
    if (busy.current) return;
    busy.current = true;
    const taken = await take().catch(() => null);
    busy.current = false;
    // Whoever closed the camera dropped this photo, also when it is open again by now
    if (!open.current || !isAt('camera')) return;
    forgetPhoto();
    photo.taken = taken;
    if (taken) return go('loading');
    photo.trouble = 'unopened';
    go('trouble');
  };
  const press = () => {
    if (onlyAlbum) return picker.current!.click();
    if (bad) {
      setView('starting');
      return setBad(null);
    }
    const el = video.current;
    if (view === 'live' && el?.videoWidth) {
      el.pause();
      send(() => shrink(el, el.videoWidth, el.videoHeight));
    }
  };
  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // So that the same one can be picked again
    if (!file) return;
    video.current?.pause();
    send(() => shrinkFile(file));
  };

  return (
    <Screen name={`camera real ${bad ? 'taken' : view}${bad || view === 'live' || (picture && view === 'starting') ? ' seen' : ''}${telling && !told ? ' telling' : ''}`} label="Camera">
      <button type="button" className="icon-button" aria-label="Close camera" onClick={() => back('')}><CrossIcon /></button>
      {/* A bad photo stays until the camera shows over it again */}
      {picture && view !== 'none' && <img className="behind-frame" src={picture} alt={bad ? 'Your photo' : ''} />}
      {!bad && <video ref={video} className="behind-frame" playsInline muted aria-label="What the camera sees" />}
      <svg className="view" aria-hidden="true" viewBox="42 118 306 460" fill="none">
        <path
          d="M46 166V148A26 26 0 0 1 72 122H90M300 122H318A26 26 0 0 1 344 148V166M344 530V548A26 26 0 0 1 318 574H300M90 574H72A26 26 0 0 1 46 548V530"
          stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round"
        />
        {/* Where the receipt goes, when there is nothing to see */}
        {!bad && view === 'none' && (
          <path d="M100 178H290V518L274 506L258 518L242 506L226 518L210 506L195 518L180 506L164 518L148 506L132 518L116 506L100 518Z" stroke="#4A1030" strokeWidth="3" strokeDasharray="7 7" strokeLinejoin="round" />
        )}
        <g className="missing" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="9 9">
          {/* Nobody says which part is blurry, so it is round all of it */}
          {bad === 'blurred' && <rect x="66" y="142" width="258" height="412" rx="16" />}
          {bad === 'cut off' && <path d="M66 470V538q0 16 16 16H308q16 0 16 -16V470" />}
        </g>
      </svg>
      <div className="sheet" inert={!told}>
        <h1 aria-live="polite">{bad ? SAY[bad] : view === 'none' ? 'Pick a photo of your receipt' : SAY.clear}</h1>
        <div className="take">
          {/* Without a camera the round button does this */}
          {!onlyAlbum && <button type="button" className="album" aria-label="Pick a photo" onClick={() => picker.current!.click()}><AlbumIcon /></button>}
          <button ref={shutter} type="button" className="shutter" aria-label={onlyAlbum ? 'Pick a photo' : bad ? 'Take it again' : 'Take photo'} onClick={press}><i /></button>
        </div>
        <input ref={picker} type="file" accept={PHOTOS} hidden onChange={pick} />
      </div>
      {telling && <Told leaving={told === true} onLeft={() => {
        setTelling(false);
        // The keyboard goes on from here
        shutter.current?.focus({ preventScroll: true });
      }} />}
    </Screen>
  );
}

/** As long as it takes to slide away. */
const AWAY = 300;

/** What happens to a photo. It comes once, before the first one. While it leaves it still catches taps, so that the second half of a double tap takes no photo. */
function Told({ leaving, onLeft }: { leaving: boolean; onLeft(): void }) {
  const sheet = useCallback((el: HTMLDivElement | null) => el?.focus({ preventScroll: true }), []);
  const left = useRef(onLeft);
  left.current = onLeft;
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => left.current(), calm() ? 0 : AWAY);
    return () => clearTimeout(timer);
  }, [leaving]);
  return (
    <>
      <div className={leaving ? 'cover dim leaving' : 'cover dim'} />
      <div ref={sheet} className={leaving ? 'from-below promise leaving' : 'from-below promise'} role="dialog" aria-labelledby="promise" tabIndex={-1}>
        <p id="promise"><span>Your photo is read by AI,</span> <span>and we don't keep it.</span> <span>We only keep the prices.</span></p>
        <button type="button" className="main-button" onClick={() => update(s => ({ ...s, told: true }))}>OK</button>
      </div>
    </>
  );
}
