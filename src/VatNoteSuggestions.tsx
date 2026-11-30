import {useState} from 'react';
import {ClipboardList} from 'lucide-react';
import {Button} from './ui';
import DictationField from './DictationField';

type Target = 'action' | 'documents' | 'watch';
type Suggestion = {target:Target; quote:string; value:string};
const fields = [
  {target:'action', label:'Prochaine action', max:600, match:/^(?:prochaine action|action(?: à faire)?|à faire)\s*[:–—]\s*(.+)$/iu},
  {target:'documents', label:'Pièces à réclamer', max:1000, match:/^(?:pièces (?:manquantes|à réclamer)|justificatifs manquants)\s*[:–—]\s*(.+)$/iu},
  {target:'watch', label:'Point de vigilance', max:1000, match:/^(?:point de vigilance|vigilance|attention)\s*[:–—]\s*(.+)$/iu},
] as const;

export function VatNoteSuggestions({onApply,clientId,voiceEnabled}: {onApply:(suggestion:Suggestion)=>void;clientId:string;voiceEnabled:boolean}) {
  const [note, setNote] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>();
  const [applied, setApplied] = useState<Target[]>([]);

  function prepare() {
    setApplied([]);
    const lines = note.split(/\r?\n/).map(line => line.trim().replace(/^[-•]\s+/, ''));
    setSuggestions(fields.flatMap(({target,match,max}) => {
      const matches = lines.flatMap(line => {
        const found = line.match(match);
        return found && found[1].trim() ? [{target,quote:line,value:found[1].trim()}] : [];
      });
      return matches.length === 1 && matches[0].value.length <= max ? matches : [];
    }));
  }

  return <details className="vd-note-assist">
    <summary><ClipboardList size={17}/> Préremplir depuis une note de passation</summary>
    <div>
      <p>Collez votre note en indiquant les rubriques « Prochaine action », « Pièces manquantes » ou « Point de vigilance », suivies de deux-points. L’extraction est effectuée sur cet appareil.</p>
      <DictationField clientId={clientId} voiceEnabled={voiceEnabled} label="Note de passation" value={note} rows={4} maxLength={5000} onValueChange={value => {
        setNote(value);setSuggestions(undefined);setApplied([]);
      }} placeholder={'Prochaine action : relancer Julie.\nPièces manquantes : justificatif de l’avoir.\nPoint de vigilance : le client envoie ses pièces en deux fois.'}/>
      <Button variant="secondary" disabled={!note.trim()} onClick={prepare}>Repérer les informations</Button>
      {suggestions && <ul aria-label="Suggestions issues de la note">{fields.map(field => {
        const suggestion = suggestions.find(item => item.target === field.target);
        return <li key={field.target}><strong>{field.label}</strong>
          {suggestion ? <><blockquote>{suggestion.quote}</blockquote>
            <Button variant="secondary" disabled={applied.includes(field.target)} onClick={() => {
              onApply(suggestion);
              setApplied(current => [...current,field.target]);
            }}>{applied.includes(field.target) ? 'Reporté dans le formulaire' : 'Reprendre cette information'}</Button></> :
            <small>À confirmer dans la note</small>}
        </li>;
      })}</ul>}
    </div>
  </details>;
}
