import {renderToString} from 'react-dom/server';
import PublicApp from './PublicApp';
import {guides} from './resource-content';
export {guides};
export function renderPublic(){return renderToString(<PublicApp/>)}
