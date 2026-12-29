import { useContext, useEffect, useState } from 'react';
import { forgetPhoto, photo } from '../reading';
import { go, isAt } from '../router';
import { getState, mustAsk, snapReal, update } from '../store';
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
    if (!isAt('camera/cut-off') || !photo.cut) return;
    const state = snapReal(getState(), new Date(), photo.cut);
    go(mustAsk(state) ? 'question' : 'items', { replace: true, change: () => {
      update(() => state);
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
