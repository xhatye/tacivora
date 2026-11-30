import HelpCenter from './HelpCenter';
import SecurityPage from './SecurityPage';

export default function TrustHelp({page}: {page: string}) {
  return page === '/aide' ? <HelpCenter/> : <SecurityPage/>;
}

