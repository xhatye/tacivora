import {renderToStaticMarkup} from 'react-dom/server';
import {LandingPage} from './LandingPage';
export const render=()=>renderToStaticMarkup(<LandingPage/>);
