// devPlayground.js - Sandbox playground for experimenting with Dev Lab APIs

import { state } from '../modules/globals.js';
import { CandelaGrid, TiltedCandelaGrid, reaimCandela } from '../modules/tiltCalculations.js';
import { devState } from './devState.js';

export function initPlayground() {
  const runBtn = document.getElementById('run-playground');
  const codeArea = document.getElementById('playground-code');
  const outputDiv = document.getElementById('playground-output');

  if (!runBtn || !codeArea || !outputDiv) return;

  runBtn.addEventListener('click', () => {
    const code = codeArea.value;
    outputDiv.textContent = 'Running...\n';

    try {
      // Expose APIs
      const sandbox = {
        state,
        CandelaGrid,
        TiltedCandelaGrid,
        reaimCandela,
        devState,
        console: {
          log: (...args) => {
            outputDiv.textContent += args.join(' ') + '\n';
          }
        }
      };

      const func = new Function(...Object.keys(sandbox), code);
      func(...Object.values(sandbox));

      if (outputDiv.textContent === 'Running...\n') {
        outputDiv.textContent = 'Code executed successfully (no output)';
      }
    } catch (error) {
      outputDiv.textContent = `ERROR: ${error.message}\n${error.stack}`;
    }
  });
}
