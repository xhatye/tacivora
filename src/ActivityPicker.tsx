import {useEffect, useId, useRef, useState, type KeyboardEvent} from 'react';
import {ChevronDown, Search} from 'lucide-react';
import activities from './naf-rev2.json';

function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
}

const catalog = activities.map(([code, label, short]) => ({
  code, label, value: short || label, search: normalize(label), compactCode: code.replace('.', '').toLowerCase()
}));

function matchingActivities(query: string) {
  const text = normalize(query);
  const terms = text.split(' ').filter(Boolean);
  if (!terms.length) return catalog;
  const code = text.replaceAll(' ', '');
  const matches = catalog.filter(activity =>
    activity.compactCode.startsWith(code) || terms.every(term => activity.search.includes(term))
  );
  const rank = (activity: typeof catalog[number]) =>
    activity.compactCode.startsWith(code) ? 0 : activity.search.startsWith(text) ? 1 : 2;
  return matches.sort((a, b) => rank(a) - rank(b));
}

export default function ActivityPicker({value, onChange}: {value: string; onChange: (value: string) => void}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const options = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [active, setActive] = useState(-1);
  const results = open ? matchingActivities(filter) : [];
  const selected = results[active];

  useEffect(() => {
    if (active >= 0) options.current?.children[active]?.scrollIntoView({block: 'nearest'});
  }, [active]);

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function showAll() {
    setFilter('');
    setActive(-1);
    setOpen(true);
  }

  function choose(activity: typeof catalog[number]) {
    onChange(activity.value);
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setFilter('');
        setOpen(true);
        setActive(event.key === 'ArrowDown' ? 0 : catalog.length - 1);
      } else if (results.length) {
        setActive(event.key === 'ArrowDown'
          ? Math.min(active + 1, results.length - 1)
          : active < 0 ? results.length - 1 : Math.max(active - 1, 0));
      }
    } else if (open && event.key === 'Enter') {
      event.preventDefault();
      if (selected) choose(selected);
      else close();
    } else if (open && event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  }

  return <div className="ob-activity">
    <label htmlFor={id}>Secteur d’activité <span>Facultatif</span></label>
    <div className="ob-activity-control">
      <Search size={17} aria-hidden="true"/>
      <input
        ref={input} id={id} type="text" role="combobox" autoComplete="off"
        aria-expanded={open} aria-controls={id + '-list'} aria-autocomplete="list"
        aria-activedescendant={selected ? id + '-' + selected.code : undefined}
        aria-describedby={id + '-help'} maxLength={100}
        placeholder="Ex. boulangerie ou 10.71C" value={value}
        onFocus={showAll}
        onClick={() => {if (!open) showAll();}}
        onBlur={close} onKeyDown={onKeyDown}
        onChange={event => {
          const next = event.target.value;
          onChange(next);
          setFilter(next);
          setActive(-1);
          setOpen(true);
          if (options.current) options.current.scrollTop = 0;
        }}
      />
      <button type="button" aria-label={open ? 'Fermer les secteurs' : 'Afficher les secteurs'}
        onMouseDown={event => event.preventDefault()}
        onClick={() => {
          if (open) close();
          else {input.current?.focus(); showAll();}
        }}>
        <ChevronDown size={16} aria-hidden="true"/>
      </button>
    </div>
    <small id={id + '-help'}>Recherchez par activité ou code APE, ou saisissez votre propre libellé.</small>
    <div className="ob-activity-popover" hidden={!open}>
      {open && <div role="status" className="ob-activity-count">
        {results.length
          ? `${results.length} activité${results.length === 1 ? '' : 's'} · Insee, NAF rév. 2`
          : 'Aucune correspondance. Vous pouvez garder votre libellé.'}
      </div>}
      <ul id={id + '-list'} ref={options} role="listbox" aria-label="Activités de la nomenclature Insee">
        {results.map((activity, index) => <li
          key={activity.code} id={id + '-' + activity.code} role="option"
          aria-selected={index === active}
          onMouseDown={event => event.preventDefault()}
          onClick={() => choose(activity)}>
          <span>{activity.label}</span><code>{activity.code}</code>
        </li>)}
      </ul>
    </div>
  </div>;
}
