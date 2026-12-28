import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AlbumIcon, CrossIcon } from '../art/Icons';
import { forgetPhoto, photo, shrink, shrinkFile } from '../reading';
import { calm, glideTo } from '../motion';
import { back, go, isAt } from '../router';
import { getState, mustAsk, snapReal, update, useApp } from '../store';
import { SAY } from './Camera';
import { CameraSheet, CutOff } from './CameraSheet';
import { Screen } from './Screen';

/** Room around it on the screen is in the photo too, so a receipt that fits the corners is always whole. */
const WANTED: MediaStreamConstraints = { video: { facingMode: 'environment', width: { ideal: 2560 }, height: { ideal: 1440 } } };

/** What the server takes. Named one by one, an iPhone turns its own HEIC photos into JPEG. */
const PHOTOS = 'image/jpeg,image/png,image/webp';

/** Why the last try found no camera: it was refused, or 'no' when there is none. Remembered for a bad photo, which shows before the camera is asked again. */
let noCamera: Refused | null = null;

/** The second half of a double tap comes within this many milliseconds. */
const DOUBLE = 500;

type View = 'starting' | 'live' | 'none';

/** 'again' when "Use the camera" was refused too, so only the shopper can undo it, in the browser. */
type Refused = 'no' | 'once' | 'again';

/** Only Safari's own menu is known here. An iPad says that it is a Mac. The app on the Home Screen has no menu. */
const SAFARI = /Version\/.*Safari\//.test(navigator.userAgent)
  && (/iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))
  && !matchMedia('(display-mode: standalone)').matches;
const HOW = SAFARI ? 'Tap the menu beside the address, then More, then Camera' : "Allow it for this page in your browser's settings";

/** The phone's camera, for testers, with the photo album beside the round button. Without a camera, the round button itself opens the album. */
export function RealCamera({ cut = false }: { /** The sheet asks whether to use a photo that is cut off. */ cut?: boolean }) {
  const { told } = useApp();
  const [telling, setTelling] = useState(!told);
  const shutter = useRef<HTMLButtonElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => void (open.current = false);
  }, []);
  // After "No, pick another" nobody asks for a camera that was refused before
  const [quiet] = useState(() => (cut ? noCamera : null));
  const [asking, setAsking] = useState(cut);
  const [found, setView] = useState<View>(quiet ? 'none' : 'starting');
  const view = cut ? 'starting' : found;
  const [refused, setRefused] = useState<Refused>(quiet ?? 'no');
  // When the camera came on in place of the album. The round button is then where another one was, so it waits a moment.
  const cameOn = useRef(-Infinity);
  const askAgain = useRef<() => void>(undefined);
  // The last photo, when it was a bad one
  const [bad, setBad] = useState(photo.bad);
  // Then the round button is the album
  const [album] = useState(() => noCamera !== null && photo.bad !== null);
  const onlyAlbum = bad ? album : view === 'none';
  const [taken] = useState((photo.bad || photo.cut) && photo.taken);
  const [picture, setPicture] = useState('');
  useEffect(() => {
    if (!taken) return;
    const url = URL.createObjectURL(taken);
    setPicture(url);
    return () => URL.revokeObjectURL(url);
  }, []);

  // Seen here once, and answered. Whoever leaves and comes back starts with a fresh view.
  useEffect(() => {
    if (!cut) forgetPhoto();
  }, [cut]);

  // On only while this screen shows it, and never before the shopper knows what happens to a photo
  const on = told === true && !bad && !cut;
  useEffect(() => {
    if (!on) return;
    let left = false;
    let stream: MediaStream | undefined;
    let latest = 0;
    let asking = false;
    let answeredAt = -Infinity;
    let now: View = found;
    let no: Refused = refused;
    const show = (next: View, refusal: Refused, tapped = false) => {
      const same = next === now && refusal === no;
      if (next === 'live' && now === 'none') cameOn.current = performance.now();
      now = next;
      no = refusal;
      const change = () => {
        setRefused(refusal);
        setView(next);
      };
      if (!same) {
        const asked = document.activeElement;
        glideTo(sheet.current!.parentElement!, '.sheet', ['.sheet h1', '.sheet p', '.take', '.ask-again'], '.view', change);
        // The keyboard goes on from the round button when "Use the camera" is gone
        if (asked && !asked.isConnected) shutter.current?.focus({ preventScroll: true });
        return;
      }
      // Refused once more: the words answer the tap
      if (tapped && !calm()) sheet.current!.querySelector('p')?.animate({ transform: ['none', 'scale(1.07)', 'none'] }, { duration: 300, easing: 'ease-out' });
    };
    const stop = () => stream?.getTracks().forEach(track => track.stop());
    const start = async (tapped = false) => {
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
        noCamera = null;
        if (!left) show('live', 'no');
      } catch (e) {
        if (turn !== latest) return;
        stop();
        if (left) return;
        const refusal = e instanceof DOMException && e.name === 'NotAllowedError';
        noCamera = !refusal ? 'no' : tapped || no === 'again' ? 'again' : 'once';
        show('none', noCamera, tapped);
      }
    };
    // A phone may take the camera away while another app is open
    const see = () => {
      if (document.hidden) return stop();
      // Whoever refused it is asked again only after a tap, but may have allowed it in the settings by now
      if (no !== 'no') return void navigator.permissions?.query({ name: 'camera' }).then(({ state }) => {
        if (state === 'granted' && no !== 'no' && !left && !document.hidden && !asking) start();
      }, () => {});
      // Without a camera nothing changes until there is one
      if (now !== 'none') setView((now = 'starting'));
      start();
    };
    // So may the album, which can take a photo too
    const closed = () => {
      const track = stream?.getTracks()[0];
      if (track && (track.readyState === 'ended' || track.muted || video.current!.paused)) see();
    };
    // Safari remembers a refusal, and shows its question again only when a tap asks directly. So nothing may come between the tap and `start`.
    askAgain.current = async () => {
      if (asking || performance.now() - answeredAt < DOUBLE) return;
      asking = true;
      await start(true);
      asking = false;
      answeredAt = performance.now();
    };
    const album = picker.current!;
    if (!quiet) start();
    album.addEventListener('cancel', closed);
    document.addEventListener('visibilitychange', see);
    return () => {
      left = true;
      askAgain.current = undefined;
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
    if (performance.now() - cameOn.current < DOUBLE) return;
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
  const useIt = () => {
    if (!isAt('camera/cut-off') || !photo.cut) return;
    const state = snapReal(getState(), new Date(), photo.cut);
    go(mustAsk(state) ? 'question' : 'items', { replace: true, change: () => {
      update(() => state);
      forgetPhoto();
    } });
  };
  const again = () => {
    // The album opens only straight from the tap
    if (quiet) picker.current!.click();
    back('camera');
  };
  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // So that the same one can be picked again
    if (!file) return;
    video.current?.pause();
    send(() => shrinkFile(file));
  };

  return (
    <Screen name={`camera real ${bad ? 'taken' : view}${bad || view === 'live' || (picture && view === 'starting') ? ' seen' : ''}${telling && !told ? ' telling' : ''}${cut ? ' cut' : ''}`} label="Camera">
      <button type="button" className="icon-button" aria-label="Close camera" inert={cut} onClick={() => back('')}><CrossIcon /></button>
      {/* A bad photo stays until the camera shows over it again */}
      {picture && <img className="behind-frame" src={picture} alt={bad ? 'Your photo' : ''} />}
      {!bad && !cut && <video ref={video} className="behind-frame" playsInline muted aria-label="What the camera sees" />}
      <svg className="view" aria-hidden="true" viewBox="42 118 306 460" fill="none">
        {/* Corners are for aiming, and an album needs none */}
        <path className="corners"
          d="M46 166V148A26 26 0 0 1 72 122H90M300 122H318A26 26 0 0 1 344 148V166M344 530V548A26 26 0 0 1 318 574H300M90 574H72A26 26 0 0 1 46 548V530"
          stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round"
        />
        {/* Where the receipt goes, when there is nothing to see */}
        {!bad && (
          <path className="outline" d="M100 178H290V518L274 506L258 518L242 506L226 518L210 506L195 518L180 506L164 518L148 506L132 518L116 506L100 518Z" stroke="#4A1030" strokeWidth="3" strokeDasharray="7 7" strokeLinejoin="round" />
        )}
        <g className="missing" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="9 9">
          {/* Nobody says which part is blurry, so it is round all of it */}
          {bad === 'blurred' && <rect x="66" y="142" width="258" height="412" rx="16" />}
          {bad === 'cut off' && <path d="M66 470V538q0 16 16 16H308q16 0 16 -16V470" />}
        </g>
      </svg>
      <div ref={sheet} className="sheet" inert={!told || cut} aria-hidden={cut || undefined}>
        <h1 aria-live="polite">{bad ? SAY[bad] : view !== 'none' ? SAY.clear : refused === 'again' ? 'The camera is still off' : 'Pick a photo of your receipt'}</h1>
        {!bad && view === 'none' && refused === 'again' && <p role="status">{HOW}</p>}
        <div className="take">
          {/* Without a camera the round button does this */}
          {!onlyAlbum && <button type="button" className="album" aria-label="Pick a photo" onClick={() => performance.now() - cameOn.current >= DOUBLE && picker.current!.click()}><AlbumIcon /></button>}
          <button ref={shutter} type="button" className="shutter" aria-label={onlyAlbum ? 'Pick a photo' : bad ? 'Take it again' : 'Take photo'} onKeyDown={e => e.repeat && e.preventDefault()} onClick={press}>{onlyAlbum ? <AlbumIcon /> : <i />}</button>
        </div>
        {!bad && view === 'none' && refused !== 'no' && <button type="button" className="ask-again" onClick={() => askAgain.current?.()}>Use the camera</button>}
      </div>
      <input ref={picker} type="file" accept={PHOTOS} hidden onChange={pick} />
      {asking && <CutOff album={quiet !== null} leaving={!cut} onYes={useIt} onNo={again} onLeft={() => {
        setAsking(false);
        shutter.current?.focus({ preventScroll: true });
      }} />}
      {telling && <Told leaving={told === true} onLeft={() => {
        setTelling(false);
        // The keyboard goes on from here
        shutter.current?.focus({ preventScroll: true });
      }} />}
    </Screen>
  );
}

/** What happens to a photo. It comes once, before the first one. */
const Told = (leaving: { leaving: boolean; onLeft(): void }) => (
  <CameraSheet name="promise" {...leaving}>
    <p id="promise"><span>Your photo is read by AI,</span> <span>and we don't keep it.</span> <span>We only keep the prices</span> <span>and the shop.</span></p>
    <button type="button" className="main-button" onClick={() => update(s => ({ ...s, told: true }))}>OK</button>
  </CameraSheet>
);
