import type {ConnectorId} from './chat-connectors';
import './chat-connectors.css';

const files={googledrive:'googledrive.png',outlook:'outlook.svg',sharepoint:'sharepoint.svg',onedrive:'onedrive.svg',pennylane:'pennylane.png',bofip:'bofip.png',gmail:'gmail.svg'};
export default function ChatConnectorIcon({id}:{id:ConnectorId}){
  return <span className="connector-mark" data-connector={id} aria-hidden="true">
    <img src={'/connectors/'+files[id]} width={18} height={18} alt=""/>
  </span>;
}
