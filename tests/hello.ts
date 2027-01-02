import { HELLOS } from '../src/hello';

/** Any of the lines of the opening screen, for tests that only need to know that it is there. */
export const HELLO = new RegExp(`^(${HELLOS.map(line => line.replace('?', '\\?')).join('|')})$`);
