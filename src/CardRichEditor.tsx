import {EditorContent, useEditor, useEditorState} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {Bold, Heading2, Italic, List, ListOrdered, Quote} from 'lucide-react';
import {richCardText, type RichCardNode} from '../shared/card-content.mjs';
import './card-rich-text.css';

const extensions = [StarterKit.configure({
  heading: {levels: [2, 3]},
  code: false,
  codeBlock: false,
  horizontalRule: false,
  link: false,
  strike: false,
  underline: false,
})];

export default function CardRichEditor({initial, onChange}: {
  initial: RichCardNode;
  onChange: (document: RichCardNode, text: string) => void;
}) {
  const editor = useEditor({
    extensions,
    content: initial,
    editorProps: {
      attributes: {role: 'textbox', 'aria-label': 'Contenu de la fiche', 'aria-multiline': 'true'},
    },
    onUpdate: ({editor}) => {
      const document = editor.getJSON() as RichCardNode;
      onChange(document, richCardText(document).trim());
    },
  });
  const active = useEditorState({
    editor,
    selector: ({editor}) => ({
      bold: editor?.isActive('bold') ?? false,
      italic: editor?.isActive('italic') ?? false,
      heading: editor?.isActive('heading', {level: 2}) ?? false,
      bullets: editor?.isActive('bulletList') ?? false,
      numbers: editor?.isActive('orderedList') ?? false,
      quote: editor?.isActive('blockquote') ?? false,
    }),
  });
  if (!editor || !active) return null;
  const controls = [
    {label:'Gras', Icon:Bold, pressed:active.bold, run:()=>editor.chain().focus().toggleBold().run()},
    {label:'Italique', Icon:Italic, pressed:active.italic, run:()=>editor.chain().focus().toggleItalic().run()},
    {label:'Intertitre', Icon:Heading2, pressed:active.heading, run:()=>editor.chain().focus().toggleHeading({level:2}).run()},
    {label:'Liste à puces', Icon:List, pressed:active.bullets, run:()=>editor.chain().focus().toggleBulletList().run()},
    {label:'Liste numérotée', Icon:ListOrdered, pressed:active.numbers, run:()=>editor.chain().focus().toggleOrderedList().run()},
    {label:'Citation', Icon:Quote, pressed:active.quote, run:()=>editor.chain().focus().toggleBlockquote().run()},
  ];
  return <div className="card-rich-editor">
    <div role="group" aria-label="Mise en forme de la fiche" className="card-format-controls">
      {controls.map(({label,Icon,pressed,run}) => <button type="button" key={label}
        aria-label={label} aria-pressed={pressed} title={label}
        onMouseDown={event => event.preventDefault()} onClick={run}><Icon size={18} aria-hidden="true"/></button>)}
    </div>
    <EditorContent editor={editor}/>
  </div>;
}
