import {renderToString} from 'react-dom/server';
import PublicApp from './PublicApp';
import {guides} from './resource-content';
import {auditGuides} from './business-guides';
export {guides,auditGuides};
export function renderPublic(){return renderToString(<PublicApp/>)}
