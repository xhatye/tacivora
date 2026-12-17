import DataAgreementPage from '../../../src/DataAgreementPage';
import {guides} from '../../../src/resource-content';
import {auditGuides} from './business-guides';
import LegalPages from './LegalPages';
import PrivacyNotice from './PrivacyNotice';
import PilotPage from './PilotPage';
import ResourcePage from './ResourcePage';

// Keep the original React SSR comment markers for the hydratable pages only.
export const routes = [
  ['mentions-legales', <LegalPages/>, true],
  ['conditions-vente', <LegalPages terms/>, false],
  ['confidentialite', <PrivacyNotice/>, false],
  ['accord-traitement', <DataAgreementPage/>, true],
  ['pilote', <PilotPage/>, false],
  ['ressources', <ResourcePage path="/ressources"/>, true],
  ...guides.map(g => [
    'ressources/' + g.slug,
    <ResourcePage path={'/ressources/' + g.slug}/>,
    g.slug !== 'checklist-passation-comptable',
  ]),
  ...auditGuides.map(g => [
    'ressources/' + g.slug,
    <ResourcePage path={'/ressources/' + g.slug}/>,
    false,
  ]),
] as const;
