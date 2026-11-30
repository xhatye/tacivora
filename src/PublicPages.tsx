import LegalPages from './LegalPages';
import PricingPage from './PricingPage';
import PrivacyNotice from './PrivacyNotice';
import ContactPage from './ContactPage';
export function PublicPage({page}:{page:string}){
 if(page==='/tarifs')return <PricingPage/>;
 if(page==='/contact')return <ContactPage/>;
 if(page==='/mentions-legales'||page==='/conditions-vente')return <LegalPages terms={page==='/conditions-vente'}/>;
 return <PrivacyNotice/>;
}
