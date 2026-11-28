import { cleanArg } from './cli-prompt.js';

describe('cleanArg', () => {
  it('revierte el escape ^ que npm agrega en Windows', () => {
    expect(cleanArg('^José^ María^', 'win32')).toBe('José María');
  });

  it('no toca valores sin escape ni en otros sistemas', () => {
    expect(cleanArg('Juan Carlos', 'win32')).toBe('Juan Carlos');
    expect(cleanArg('^raro^', 'linux')).toBe('^raro^');
    expect(cleanArg(undefined, 'win32')).toBeUndefined();
  });
});
