import { useContext, useEffect, useState } from 'react';
import { forgetPhoto, photo } from '../reading';
import { go, isAt } from '../router';
import { getState, mustAsk, snapReal, update, type State } from '../store';
import { CutOff } from './CameraSheet';
import { PickPhoto } from './PhotoPicker';
import { Screen } from './Screen';

export function CutPhoto() {
  const pickAnother = useContext(PickPhoto);
  const [picture, setPicture] = useState<string>();
  useEffect(() => {
    const url = URL.createObjectURL(photo.taken!);
    setPicture(url);
    return () => URL.revokeObjectURL(url);
  }, []);
  const useIt = () => {
    const cut = photo.cut;
    if (!isAt('camera/cut-off') || !cut) return;
    const now = new Date();
    const start = (state: State) => snapReal(state, now, cut);
    go(mustAsk(start(getState())) ? 'question' : 'items', { replace: true, change: () => {
      update(start);
      forgetPhoto();
    } });
  };
  const again = () => {
    if (!isAt('camera/cut-off')) return;
    forgetPhoto();
    go('', { replace: true });
    pickAnother();
  };

  return (
    <Screen name="camera cut" label="Your photo">
      <img className="cut-photo" src={picture} alt="" />
      <CutOff album leaving={false} onLeft={() => {}} onYes={useIt} onNo={again} />
    </Screen>
  );
}
