import { COLOR_MODE_KEY } from '@/lib/color-mode';
import { ColorModeKeeper, FirstLoadScript } from './ColorModeToggle';

const SCRIPT = `try{if(localStorage.getItem('${COLOR_MODE_KEY}')==='dark')document.documentElement.dataset.mode='dark'}catch(e){}`;

export function ColorModeScript() {
  return (
    <>
      <FirstLoadScript code={SCRIPT} />
      <ColorModeKeeper />
    </>
  );
}
