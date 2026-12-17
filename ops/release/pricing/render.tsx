import {renderToStaticMarkup} from 'react-dom/server';
import Offers from './AuditPricingOffers';
import Comparison from './AuditPricingComparison';

// The public subscription page has only two layouts. Never offer the retired Pack.
export const layouts = [false, true].map(annual => renderToStaticMarkup(
  <>
    <Offers annual={annual} pack={false} />
    <Comparison annual={annual} />
  </>
));
