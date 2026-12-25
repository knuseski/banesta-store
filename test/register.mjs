import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

register('./support/alias-loader.mjs', pathToFileURL(`${import.meta.dirname}/`));
