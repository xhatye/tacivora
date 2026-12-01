import {useMemo,type ReactNode,type RefObject} from 'react';
import {AssistantRuntimeProvider,ThreadPrimitive,SelectionToolbarPrimitive,useExternalStoreRuntime,type ThreadMessageLike} from '@assistant-ui/react';
import {ArrowDown,Quote} from 'lucide-react';
import './assistant-runtime-bridge.css';
// The existing application is the only owner of messages, permissions and requests.
// IDs only: no extra message store, cloud adapter, model API or external service.
const identityMessage=(message:ThreadMessageLike)=>message;
const disabledSend=async()=>{throw Error('Utilisez le champ de question Tacivora.');};
export function AssistantRuntimeBridge({ids,running,children}:{ids:string[];running:boolean;children:ReactNode}){
 const signature=JSON.stringify(ids);
 const messages=useMemo<ThreadMessageLike[]>(()=>JSON.parse(signature).map((id:string)=>({id,role:'assistant',content:[{type:'text',text:''}]})),[signature]);
 const runtime=useExternalStoreRuntime({messages,convertMessage:identityMessage,isRunning:running,onNew:disabledSend});
 return <AssistantRuntimeProvider runtime={runtime}><ThreadPrimitive.Root asChild>{children}</ThreadPrimitive.Root></AssistantRuntimeProvider>;
}
export function AssistantViewport({messagesRef,children}:{messagesRef:RefObject<HTMLDivElement|null>;children:ReactNode}){
 return <ThreadPrimitive.Viewport asChild autoScroll={false} scrollToBottomOnInitialize={false} scrollToBottomOnRunStart={false} scrollToBottomOnThreadSwitch={false}>
   <div className="chat-messages" ref={messagesRef} aria-live="polite">{children}
     <ThreadPrimitive.ScrollToBottom className="aui-jump-latest" behavior="auto" aria-label="Aller à la dernière réponse" title="Aller à la dernière réponse"><ArrowDown size={15}/><span>Dernière réponse</span></ThreadPrimitive.ScrollToBottom>
   </div>
 </ThreadPrimitive.Viewport>;
}
export function AssistantSelectionTools({disabled,onQuote}:{disabled:boolean;onQuote:(value:string)=>void}){
 if(disabled)return null;
 return <SelectionToolbarPrimitive.Root className="aui-selection-tools">
   <button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>{const selection=window.getSelection();if(!selection?.rangeCount||selection.isCollapsed)return;const range=selection.getRangeAt(0);const parent=(n:Node)=>n.nodeType===Node.ELEMENT_NODE?n as Element:n.parentElement;const first=parent(range.startContainer)?.closest('.chat-answer[data-aui-quote-selectable]');const last=parent(range.endContainer)?.closest('.chat-answer[data-aui-quote-selectable]');if(!first||first!==last)return;const value=selection.toString().trim();if(!value)return;selection.removeAllRanges();onQuote(value.slice(0,600));}}><Quote size={14}/> Citer dans ma question</button>
 </SelectionToolbarPrimitive.Root>;
}
