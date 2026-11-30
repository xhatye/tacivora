import PhoneCapture from './PhoneCapture';
import './macbook-showcase.css';
export {default as AssuranceSection} from './AssuranceSection';
export {default as ProductGallery} from './ProductFeatureGallery';

export function DeviceShowcase(){return <figure className="pc-devices"><div className="pc-macbook"><img className="pc-macbook-screen" src="/product/dossier-macbook-v2.jpg" alt="Dossier Atelier Lumière : consignes de passation et points à reprendre dans Tacivora" width={1600} height={1028} fetchPriority="high"/><img className="pc-macbook-frame" src="/product/macbook-pro-16-provided.png" alt="" width={800} height={489} fetchPriority="high"/></div><PhoneCapture/></figure>}
